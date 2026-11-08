import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { createStore } from './store.js';
import {
  loadSessionSecret,
  signToken,
  verifyToken,
  createRateLimiter,
  buildSessionUser
} from './auth.js';
import { mergeById, mergeAttendance } from '../src/utils/attendanceMerge.js';
import {
  DEFAULT_TEMPLATE_MASUK,
  DEFAULT_TEMPLATE_PULANG,
  DEFAULT_TEMPLATE_ALFA
} from '../src/data/waDefaults.js';
import { createAlfaScheduler } from './alfa.js';
import {
  WA_SECRET_KEY,
  isValidToken,
  resolveToken,
  tokenHint,
  normalizePhone,
  fillTemplate,
  sendFonnte
} from './whatsapp.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ---------------------------------------------------------------------------
// Konfigurasi key data & hak tulis per peran
// ---------------------------------------------------------------------------
const PETUGAS_KEY = 'presensi_petugas_list';
const LEGACY_SESSION_KEY = 'presensi_user';

const ALL_ROLES = ['superadmin', 'petugas', 'walikelas'];
const DATA_KEYS = {
  presensi_school_config: { type: 'object', write: ['superadmin'] },
  presensi_classes_detail: { type: 'array', write: ['superadmin'] },
  presensi_teachers: { type: 'array', write: ['superadmin'] },
  presensi_holidays: { type: 'array', write: ['superadmin'] },
  presensi_waconfig: { type: 'object', write: ['superadmin'] },
  presensi_students: { type: 'array', write: ALL_ROLES },
  presensi_attendance: { type: 'array', write: ALL_ROLES },
  presensi_walogs: { type: 'array', write: ALL_ROLES },
  presensi_pengajuan_izin: { type: 'array', write: ['superadmin', 'walikelas'] }
};

const DEFAULTS = {
  presensi_school_config: {
    namaSekolah: 'SMAN 1 Teladan',
    alamatSekolah: 'Jl. Pendidikan No. 45, Kota Teladan',
    telepon: '(021) 7890123',
    website: 'sman1teladan.sch.id',
    logoUrl: '',
    tahunAjaran: '2026/2027',
    semester: 'Ganjil',
    jamMasuk: '07:00',
    toleransiKeterlambatan: '07:15',
    jamPulang: '15:00',
    hariKerja: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'],
    kepalaSekolah: '',
    nipKepalaSekolah: '',
    autoAlfa: false,
    jamBatasAlfa: '09:00'
  },
  presensi_classes_detail: [],
  presensi_teachers: [],
  presensi_students: [],
  presensi_attendance: [],
  presensi_holidays: [],
  presensi_waconfig: {
    autoSendMasuk: false,
    autoSendPulang: false,
    autoSendAlfa: false,
    templateMasuk: DEFAULT_TEMPLATE_MASUK,
    templatePulang: DEFAULT_TEMPLATE_PULANG,
    templateAlfa: DEFAULT_TEMPLATE_ALFA
  },
  presensi_walogs: [],
  presensi_pengajuan_izin: []
};

// Data yang juga ditulis server (alfa otomatis, izin publik, log WA) digabung per ID,
// agar browser dengan data usang tidak menimpa catatan yang dibuat pihak lain.
const MERGE_KEYS = {
  presensi_attendance: mergeAttendance,
  presensi_walogs: mergeById,
  presensi_pengajuan_izin: mergeById
};

const IZIN_TYPES = ['Sakit', 'Izin', 'Dispensasi'];

// ---------------------------------------------------------------------------
// Util
// ---------------------------------------------------------------------------
let store;
let sessionSecret;

const loginLimiter = createRateLimiter({ max: 8, windowMs: 15 * 60 * 1000 });
const loginIpLimiter = createRateLimiter({ max: 40, windowMs: 15 * 60 * 1000 });
const publicLimiter = createRateLimiter({ max: 40, windowMs: 15 * 60 * 1000 });
const waLimiter = createRateLimiter({ max: 120, windowMs: 60 * 1000 });

const isBcryptHash = (v) => typeof v === 'string' && /^\$2[aby]\$\d{2}\$.{53}$/.test(v);
const publicAccount = ({ password, ...rest }) => rest;
const newId = (prefix) => `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

// Dummy hash agar waktu respons login tidak membedakan akun yang ada/tidak ada.
const DUMMY_HASH = bcrypt.hashSync('tidak-ada-akun', 10);

let lock = Promise.resolve();
const withLock = (fn) => {
  const run = lock.then(fn, fn);
  lock = run.catch(() => {});
  return run;
};

const loadPetugas = async () => (await store.get(PETUGAS_KEY)) || [];

function fail(res, status, message) {
  return res.status(status).json({ success: false, error: message });
}

// ---------------------------------------------------------------------------
// Seed & migrasi
// ---------------------------------------------------------------------------
async function seed() {
  // Sesi tidak lagi disimpan di database (sebelumnya dibagikan ke semua pengunjung).
  await store.remove(LEGACY_SESSION_KEY);

  const existing = await store.getAll();

  let petugasList = Array.isArray(existing[PETUGAS_KEY]) ? existing[PETUGAS_KEY] : [];
  let changed = false;

  // Migrasi password teks biasa menjadi hash bcrypt.
  petugasList = await Promise.all(
    petugasList.map(async (p) => {
      if (p.password && !isBcryptHash(p.password)) {
        changed = true;
        return { ...p, password: await bcrypt.hash(p.password, 10) };
      }
      return p;
    })
  );

  // Buat superadmin bawaan hanya jika belum ada. Password yang sudah diubah tidak direset.
  if (!petugasList.some((p) => p.role === 'superadmin')) {
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
    petugasList.unshift({
      id: 'USR-001',
      username: 'superadmin',
      email: process.env.ADMIN_EMAIL || 'admin@sman1teladan.sch.id',
      password: await bcrypt.hash(adminPassword, 10),
      role: 'superadmin',
      nama: 'Super Administrator',
      guruId: null,
      statusAktif: true
    });
    changed = true;
    if (!process.env.ADMIN_PASSWORD) {
      console.warn('Superadmin bawaan dibuat dengan password default "admin123". Segera ganti, atau set ADMIN_PASSWORD.');
    }
  }

  if (changed) {
    await store.set(PETUGAS_KEY, petugasList);
    console.log('Daftar petugas dibuat/dimigrasi.');
  }

  for (const [key, value] of Object.entries(DEFAULTS)) {
    if (existing[key] === undefined) {
      await store.set(key, value);
      console.log(`Data default dibuat untuk key: ${key}`);
    }
  }

  // Perbaiki template bawaan lama yang salah ({nama} ({nama})) dan pindahkan API key lama
  // dari data biasa (terbaca semua peran) ke penyimpanan rahasia server.
  const wa = existing.presensi_waconfig;
  if (wa && typeof wa === 'object') {
    const fixed = { ...wa };
    for (const field of ['templateMasuk', 'templatePulang']) {
      if (typeof fixed[field] === 'string') {
        fixed[field] = fixed[field].replaceAll('{nama} ({nama})', '{nama} ({kelas})');
      }
    }
    if ('apiKey' in fixed) {
      const legacyKey = String(fixed.apiKey || '').trim();
      if (legacyKey && isValidToken(legacyKey) && !(await store.get(WA_SECRET_KEY))?.token) {
        await store.set(WA_SECRET_KEY, { token: legacyKey });
        console.log('API key WhatsApp lama dipindahkan ke penyimpanan rahasia server.');
      }
      delete fixed.apiKey;
    }
    delete fixed.provider;
    if (JSON.stringify(fixed) !== JSON.stringify(wa)) {
      await store.set('presensi_waconfig', fixed);
      console.log('Template WhatsApp lama diperbaiki.');
    }
  }
}

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const data = verifyToken(sessionSecret, token);
  if (!data) return fail(res, 401, 'Sesi tidak valid atau telah berakhir. Silakan login kembali.');

  const [petugasList, teachers, classes] = await Promise.all([
    loadPetugas(),
    store.get('presensi_teachers'),
    store.get('presensi_classes_detail')
  ]);
  const account = petugasList.find((p) => p.id === data.sub);
  if (!account || account.statusAktif === false) {
    return fail(res, 401, 'Akun tidak ditemukan atau dinonaktifkan.');
  }

  req.account = account;
  req.user = buildSessionUser(account, teachers || [], classes || []);
  next();
}

const requireSuperadmin = (req, res, next) => {
  if (req.user.role !== 'superadmin') return fail(res, 403, 'Hanya Superadmin yang dapat melakukan aksi ini.');
  next();
};

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
app.post('/api/login', async (req, res) => {
  const identifier = String(req.body?.identifier || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const remember = Boolean(req.body?.remember);

  if (!identifier || !password) {
    return fail(res, 400, 'Silakan masukkan username/email dan kata sandi.');
  }

  const key = `${req.ip}|${identifier}`;
  if (loginLimiter.isBlocked(key) || loginIpLimiter.isBlocked(req.ip)) {
    return fail(res, 429, 'Terlalu banyak percobaan login. Coba lagi dalam beberapa menit.');
  }

  const petugasList = await loadPetugas();
  const account = petugasList.find(
    (p) =>
      (p.username && p.username.toLowerCase() === identifier) ||
      (p.email && p.email.toLowerCase() === identifier)
  );

  const passwordOk = await bcrypt.compare(password, account?.password || DUMMY_HASH);

  if (!account || !passwordOk) {
    loginLimiter.hit(key);
    loginIpLimiter.hit(req.ip);
    return fail(res, 401, 'Username/email atau kata sandi salah.');
  }

  if (account.statusAktif === false) {
    return fail(res, 403, 'Akun Anda dinonaktifkan. Hubungi Administrator.');
  }

  loginLimiter.reset(key);

  const [teachers, classes] = await Promise.all([
    store.get('presensi_teachers'),
    store.get('presensi_classes_detail')
  ]);

  res.json({
    success: true,
    token: signToken(sessionSecret, account.id, remember),
    user: buildSessionUser(account, teachers || [], classes || [])
  });
});

app.get('/api/me', requireAuth, (req, res) => {
  res.json({ success: true, user: req.user });
});

// ---------------------------------------------------------------------------
// Data aplikasi (butuh login)
// ---------------------------------------------------------------------------
app.get('/api/data', requireAuth, async (req, res) => {
  const all = await store.getAll();
  const data = {};
  for (const key of Object.keys(DATA_KEYS)) {
    if (all[key] !== undefined) data[key] = all[key];
  }
  if (data.presensi_waconfig) {
    const { apiKey, ...safeWaConfig } = data.presensi_waconfig;
    data.presensi_waconfig = safeWaConfig;
  }
  res.json({ success: true, data });
});

app.post('/api/data/:key', requireAuth, async (req, res) => {
  const { key } = req.params;
  const rule = DATA_KEYS[key];
  if (!rule) return fail(res, 404, 'Key data tidak dikenal.');
  if (!rule.write.includes(req.user.role)) {
    return fail(res, 403, 'Anda tidak memiliki izin untuk mengubah data ini.');
  }

  const value = req.body?.value;
  const validType = rule.type === 'array' ? Array.isArray(value) : value && typeof value === 'object' && !Array.isArray(value);
  if (!validType) return fail(res, 400, `Format data tidak valid (diharapkan ${rule.type}).`);

  let toSave = value;
  if (key === 'presensi_waconfig') {
    // Token tidak boleh tersimpan di data biasa; kelola lewat /api/wa/config.
    const { apiKey, ...rest } = value;
    toSave = rest;
  }

  const merge = MERGE_KEYS[key];
  if (merge) {
    // replace: true hanya untuk restore/reset oleh Superadmin; selain itu data digabung per ID.
    const replace = req.body?.replace === true;
    if (replace && req.user.role !== 'superadmin') {
      return fail(res, 403, 'Hanya Superadmin yang dapat mengganti seluruh data.');
    }
    return withLock(async () => {
      const stored = (await store.get(key)) || [];
      await store.set(key, replace ? toSave : merge(toSave, stored));
      res.json({ success: true, key });
    });
  }

  await store.set(key, toSave);
  res.json({ success: true, key });
});

// ---------------------------------------------------------------------------
// WhatsApp Gateway (Fonnte)
// ---------------------------------------------------------------------------
const WA_TYPE_LABEL = {
  masuk: 'Masuk',
  pulang: 'Pulang',
  izin: 'Persetujuan Izin',
  koreksi: 'Koreksi Status',
  alfa: 'Alfa',
  test: 'Uji Coba'
};

const clip = (value, max) => String(value ?? '').trim().slice(0, max);

const jakartaTime = () =>
  new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });

// Mengirim pesan & membentuk entri log dengan status sebenarnya.
async function dispatchWa({ type, rawTarget, nama, kelas, message }) {
  const log = {
    id: newId('WAL'),
    waktu: jakartaTime(),
    target: String(rawTarget || '-'),
    nama,
    kelas,
    tipe: WA_TYPE_LABEL[type],
    pesan: message
  };

  const target = normalizePhone(rawTarget);
  if (!target) {
    return { ...log, status: 'Gagal', keterangan: 'Nomor WhatsApp kosong atau tidak valid.' };
  }
  log.target = target;

  const { token } = await resolveToken(store);
  if (!token) {
    return { ...log, status: 'Gagal', keterangan: 'Token Fonnte belum diatur.' };
  }

  const result = await sendFonnte(token, target, message);
  return result.ok
    ? { ...log, status: 'Terkirim' }
    : { ...log, status: 'Gagal', keterangan: result.reason };
}

const alfaScheduler = createAlfaScheduler({
  get store() { return store; },
  withLock,
  dispatchWa
});

// Jalankan pencatatan alfa sekarang (Superadmin). Melewati pengecekan jam batas, tetapi tetap
// menghormati hari kerja, hari libur, dan pengaman "belum ada presensi masuk".
app.post('/api/alfa/run', requireAuth, requireSuperadmin, async (req, res) => {
  const { result } = await alfaScheduler.run({ manual: true });
  res.json({ success: true, data: result });
});

app.get('/api/wa/config', requireAuth, requireSuperadmin, async (req, res) => {
  const { token, source } = await resolveToken(store);
  res.json({
    success: true,
    data: { tokenSet: Boolean(token), tokenSource: source, tokenHint: tokenHint(token) }
  });
});

app.put('/api/wa/config', requireAuth, requireSuperadmin, async (req, res) => {
  if (process.env.FONNTE_TOKEN) {
    return fail(res, 409, 'Token dikelola lewat variabel lingkungan FONNTE_TOKEN di server.');
  }

  if (req.body?.clearToken) {
    await store.remove(WA_SECRET_KEY);
  } else if (req.body?.token !== undefined) {
    const token = String(req.body.token).trim();
    if (!isValidToken(token)) return fail(res, 400, 'Format token tidak valid.');
    await store.set(WA_SECRET_KEY, { token });
  }

  const { token, source } = await resolveToken(store);
  res.json({
    success: true,
    data: { tokenSet: Boolean(token), tokenSource: source, tokenHint: tokenHint(token) }
  });
});

// Notifikasi otomatis. Nomor tujuan & isi pesan disusun server dari data siswa/guru,
// sehingga endpoint ini tidak dapat dipakai untuk mengirim ke nomor sembarang.
app.post('/api/wa/notify', requireAuth, async (req, res) => {
  if (waLimiter.isBlocked(req.account.id)) {
    return fail(res, 429, 'Terlalu banyak permintaan pengiriman. Coba lagi sebentar.');
  }
  waLimiter.hit(req.account.id);

  const { type } = req.body || {};
  if (!['masuk', 'pulang', 'izin', 'koreksi'].includes(type)) {
    return fail(res, 400, 'Tipe notifikasi tidak dikenal.');
  }
  if (type === 'izin' && !['superadmin', 'walikelas'].includes(req.user.role)) {
    return fail(res, 403, 'Anda tidak memiliki izin untuk aksi ini.');
  }

  const config = (await store.get('presensi_waconfig')) || {};
  if (type === 'masuk' && !config.autoSendMasuk) {
    return res.json({ success: true, skipped: true });
  }
  if (type === 'pulang' && !config.autoSendPulang) {
    return res.json({ success: true, skipped: true });
  }

  // Persetujuan izin hanya diteruskan jika WhatsApp memang sudah dikonfigurasi.
  if (type === 'izin' && !(await resolveToken(store)).token) {
    return res.json({ success: true, skipped: true });
  }

  const isGuru = req.body.tipePerson === 'guru';
  const people = (await store.get(isGuru ? 'presensi_teachers' : 'presensi_students')) || [];
  const person = people.find((p) => p.id === req.body.personId);
  if (!person) return fail(res, 404, 'Data penerima tidak ditemukan.');

  const nama = person.nama;
  const kelas = isGuru ? person.mapel || '' : person.kelas || '';
  const rawTarget = isGuru ? person.phone : person.phoneOrtu;

  let message;
  if (type === 'masuk' || type === 'pulang') {
    message = fillTemplate(type === 'masuk' ? config.templateMasuk : config.templatePulang, {
      nama,
      kelas,
      jam: clip(req.body.jam, 12),
      tanggal: clip(req.body.tanggal, 10)
    });
  } else if (type === 'izin') {
    const jenis = IZIN_TYPES.includes(req.body.jenis) ? req.body.jenis : 'izin';
    message = `Pemberitahuan Wali Kelas: Pengajuan ${jenis} ananda ${nama} (${kelas}) telah DISETUJUI. Catatan: ${clip(req.body.catatan, 300) || '-'}`;
  } else {
    message = `Pemberitahuan: Status kehadiran ananda ${nama} diubah menjadi: ${clip(req.body.status, 30)} (${clip(req.body.keterangan, 300) || '-'}).`;
  }

  res.json({ success: true, log: await dispatchWa({ type, rawTarget, nama, kelas, message }) });
});

app.post('/api/wa/test', requireAuth, requireSuperadmin, async (req, res) => {
  if (waLimiter.isBlocked(req.account.id)) {
    return fail(res, 429, 'Terlalu banyak permintaan pengiriman. Coba lagi sebentar.');
  }
  waLimiter.hit(req.account.id);

  const config = (await store.get('presensi_school_config')) || {};
  const rawTarget = String(req.body?.target || '');
  const nama = clip(req.body?.nama, 80) || 'Siswa Uji Coba';
  const message = `[TEST] Pesan uji coba dari Sistem Presensi ${config.namaSekolah || 'Sekolah'}. Notifikasi untuk ${nama} berhasil terkirim.`;

  res.json({ success: true, log: await dispatchWa({ type: 'test', rawTarget, nama, kelas: '-', message }) });
});

// ---------------------------------------------------------------------------
// Manajemen akun petugas (hanya Superadmin)
// ---------------------------------------------------------------------------
async function resolveAccountInput(body, petugasList, editingId) {
  const username = String(body?.username || '').trim();
  const email = String(body?.email || '').trim();
  const role = body?.role === 'superadmin' ? 'superadmin' : 'admin';
  const guruId = body?.guruId || null;

  if (!/^[a-zA-Z0-9._-]{3,32}$/.test(username)) {
    return { error: 'Username 3-32 karakter (huruf, angka, titik, garis bawah, strip).' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Format email tidak valid.' };
  }

  const others = petugasList.filter((p) => p.id !== editingId);
  if (others.some((p) => p.username?.toLowerCase() === username.toLowerCase())) {
    return { error: `Username @${username} sudah dipakai.` };
  }
  if (others.some((p) => p.email?.toLowerCase() === email.toLowerCase())) {
    return { error: `Email ${email} sudah dipakai.` };
  }

  let nama = username.toUpperCase();
  if (guruId) {
    const linked = others.find((p) => p.guruId === guruId);
    if (linked) {
      return { error: `Guru ini sudah ditautkan ke akun lain (@${linked.username}). Satu guru hanya dapat ditautkan ke satu akun.` };
    }
    const teachers = (await store.get('presensi_teachers')) || [];
    const guru = teachers.find((t) => t.id === guruId);
    if (!guru) return { error: 'Data guru yang dipilih tidak ditemukan.' };
    nama = guru.nama;
  }

  return { username, email, role, guruId, nama };
}

const hasActiveSuperadmin = (list) =>
  list.some((p) => p.role === 'superadmin' && p.statusAktif !== false);

app.get('/api/petugas', requireAuth, requireSuperadmin, async (req, res) => {
  res.json({ success: true, data: (await loadPetugas()).map(publicAccount) });
});

app.post('/api/petugas', requireAuth, requireSuperadmin, (req, res) =>
  withLock(async () => {
    const list = await loadPetugas();
    const input = await resolveAccountInput(req.body, list, null);
    if (input.error) return fail(res, 400, input.error);

    const password = String(req.body?.password || '');
    if (password.length < 6) return fail(res, 400, 'Password minimal 6 karakter.');

    const account = {
      id: newId('USR'),
      ...input,
      password: await bcrypt.hash(password, 10),
      statusAktif: true
    };
    const next = [...list, account];
    await store.set(PETUGAS_KEY, next);
    res.json({ success: true, data: next.map(publicAccount) });
  })
);

app.put('/api/petugas/:id', requireAuth, requireSuperadmin, (req, res) =>
  withLock(async () => {
    const list = await loadPetugas();
    const current = list.find((p) => p.id === req.params.id);
    if (!current) return fail(res, 404, 'Akun tidak ditemukan.');

    const input = await resolveAccountInput(req.body, list, current.id);
    if (input.error) return fail(res, 400, input.error);

    let password = current.password;
    if (req.body?.password) {
      if (String(req.body.password).length < 6) return fail(res, 400, 'Password minimal 6 karakter.');
      password = await bcrypt.hash(String(req.body.password), 10);
    }

    const updated = { ...current, ...input, password };
    const next = list.map((p) => (p.id === current.id ? updated : p));
    if (!hasActiveSuperadmin(next)) {
      return fail(res, 400, 'Harus ada minimal satu akun Superadmin aktif.');
    }

    await store.set(PETUGAS_KEY, next);
    res.json({ success: true, data: next.map(publicAccount) });
  })
);

app.delete('/api/petugas/:id', requireAuth, requireSuperadmin, (req, res) =>
  withLock(async () => {
    if (req.params.id === req.account.id) {
      return fail(res, 400, 'Anda tidak dapat menghapus akun yang sedang digunakan.');
    }
    const list = await loadPetugas();
    if (!list.some((p) => p.id === req.params.id)) return fail(res, 404, 'Akun tidak ditemukan.');

    const next = list.filter((p) => p.id !== req.params.id);
    if (!hasActiveSuperadmin(next)) {
      return fail(res, 400, 'Harus ada minimal satu akun Superadmin aktif.');
    }
    await store.set(PETUGAS_KEY, next);
    res.json({ success: true, data: next.map(publicAccount) });
  })
);

// ---------------------------------------------------------------------------
// Portal layanan publik (tanpa login, data dibatasi)
// ---------------------------------------------------------------------------
const publicGuard = (req, res, next) => {
  if (publicLimiter.isBlocked(req.ip)) {
    return fail(res, 429, 'Terlalu banyak permintaan. Coba lagi beberapa menit lagi.');
  }
  publicLimiter.hit(req.ip);
  next();
};

app.get('/api/public/info', async (req, res) => {
  const config = (await store.get('presensi_school_config')) || {};
  const classes = (await store.get('presensi_classes_detail')) || [];
  res.json({
    success: true,
    data: {
      schoolConfig: {
        namaSekolah: config.namaSekolah || '',
        logoUrl: config.logoUrl || ''
      },
      classes: classes.map((c) => ({ id: c.id, nama: c.nama }))
    }
  });
});

app.post('/api/public/cek-kehadiran', publicGuard, async (req, res) => {
  const query = String(req.body?.query || '').trim().toLowerCase();
  if (!query) return fail(res, 400, 'Masukkan NISN atau nama lengkap siswa.');

  const students = (await store.get('presensi_students')) || [];
  const student = students.find(
    (s) => String(s.nisn || '').toLowerCase() === query || String(s.nama || '').toLowerCase() === query
  );
  if (!student) return res.json({ success: true, notFound: true });

  const attendance = (await store.get('presensi_attendance')) || [];
  const logs = attendance
    .filter((a) => a.personId === student.id)
    .sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)))
    .slice(0, 10)
    .map(({ tanggal, status, jamMasuk, jamPulang, keterangan }) => ({
      tanggal,
      status,
      jamMasuk,
      jamPulang,
      keterangan
    }));

  res.json({
    success: true,
    student: { nama: student.nama, kelas: student.kelas, nisn: student.nisn },
    logs
  });
});

app.post('/api/public/izin', publicGuard, (req, res) =>
  withLock(async () => {
    const nama = String(req.body?.nama || '').trim();
    const kelas = String(req.body?.kelas || '').trim();
    const jenis = IZIN_TYPES.includes(req.body?.jenis) ? req.body.jenis : null;
    const keterangan = String(req.body?.keterangan || '').trim().slice(0, 500);
    const tanggal = String(req.body?.tanggal || '');
    const fileName = String(req.body?.fileName || '').slice(0, 150);

    if (!nama || !kelas || !jenis) return fail(res, 400, 'Nama, kelas, dan jenis izin wajib diisi.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return fail(res, 400, 'Format tanggal tidak valid.');
    if (!fileName) return fail(res, 400, 'Upload Surat Sakit / Bukti Izin wajib diisi!');

    const students = (await store.get('presensi_students')) || [];
    const student = students.find(
      (s) => s.kelas === kelas && String(s.nama || '').toLowerCase() === nama.toLowerCase()
    );
    if (!student) {
      return fail(res, 404, 'Siswa tidak ditemukan pada kelas tersebut. Pastikan nama lengkap dan kelas sudah benar.');
    }

    const list = (await store.get('presensi_pengajuan_izin')) || [];
    const izin = {
      id: newId('IZN'),
      studentId: student.id,
      nama: student.nama,
      kelas: student.kelas,
      tipe: jenis,
      jenis,
      alasan: keterangan,
      keterangan,
      tanggalMulai: tanggal,
      tanggalSelesai: tanggal,
      status: 'Menunggu Review',
      lampiran: fileName,
      fileData: null,
      dokumenBukti: fileName,
      createdAt: new Date().toISOString()
    };
    await store.set('presensi_pengajuan_izin', [izin, ...list]);
    res.json({ success: true });
  })
);

// ---------------------------------------------------------------------------
// Static frontend
// ---------------------------------------------------------------------------
const distDir = path.join(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^\/(?!api\/).*/, (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use('/api', (req, res) => fail(res, 404, 'Endpoint tidak ditemukan.'));

app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  fail(res, 500, 'Terjadi kesalahan pada server.');
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
try {
  store = await createStore();
  sessionSecret = await loadSessionSecret(store);
  await seed();
} catch (err) {
  console.error('Gagal menginisialisasi server:', err);
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  alfaScheduler.start();
});
