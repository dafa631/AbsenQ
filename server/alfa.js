import crypto from 'crypto';
import { mergeById, mergeAttendance } from '../src/utils/attendanceMerge.js';
import { DEFAULT_TEMPLATE_ALFA } from '../src/data/waDefaults.js';
import { resolveToken, fillTemplate } from './whatsapp.js';

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const DEFAULT_BATAS_ALFA = '09:00';
const FATAL_WA_ERROR = /token|quota/i;
const INVALID_NUMBER = 'Nomor WhatsApp kosong atau tidak valid.';

const newId = (prefix) => `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Tanggal, jam, dan nama hari menurut WIB (Asia/Jakarta), terlepas dari zona waktu server.
export function jakartaParts(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value])
  );
  const date = `${parts.year}-${parts.month}-${parts.day}`;
  return {
    date,
    time: `${parts.hour}:${parts.minute}`,
    weekday: HARI[new Date(`${date}T00:00:00Z`).getUTCDay()]
  };
}

// deps: { store, withLock, dispatchWa }
//  - withLock(fn): serialisasi tulis data agar tidak bentrok dengan request lain
//  - dispatchWa({ type, rawTarget, nama, kelas, message }) -> log WhatsApp
//
// Mengembalikan { result, sending }. `result` tersedia segera setelah alfa dicatat;
// `sending` (Promise atau null) selesai setelah semua WhatsApp diproses.
async function execute(deps, { manual, now, doneDate, sleepMs }) {
  const { store, withLock, dispatchWa } = deps;
  const { date, time, weekday } = jakartaParts(now);

  const config = (await store.get('presensi_school_config')) || {};
  const batas = /^\d{2}:\d{2}$/.test(config.jamBatasAlfa || '') ? config.jamBatasAlfa : DEFAULT_BATAS_ALFA;

  const skip = (reason) => ({ result: { status: 'skipped', reason, date }, sending: null });

  if (!manual) {
    if (!config.autoAlfa) return skip('Pencatatan alfa otomatis nonaktif.');
    if (doneDate === date) return skip('Hari ini sudah diproses.');
    if (time < batas) return skip(`Belum melewati batas jam alfa (${batas} WIB).`);
  }

  const hariKerja = Array.isArray(config.hariKerja) ? config.hariKerja : [];
  if (!hariKerja.includes(weekday)) return skip(`${weekday} bukan hari kerja sekolah.`);

  const holidays = (await store.get('presensi_holidays')) || [];
  const libur = holidays.find((h) => h.tanggal === date);
  if (libur) return skip(`Hari libur: ${libur.keterangan || libur.tipe || date}.`);

  // Tahap 1 (di bawah lock): tentukan siapa yang alfa dan catat.
  const phase1 = await withLock(async () => {
    const attendance = (await store.get('presensi_attendance')) || [];
    const today = attendance.filter((a) => a.tanggal === date);

    // Pengaman: bila belum ada satu pun presensi masuk, kemungkinan hari tidak efektif / kiosk belum dipakai.
    if (!today.some((a) => a.jamMasuk)) {
      return { skippedReason: 'Belum ada presensi masuk hari ini, pencatatan alfa dilewati.' };
    }

    const handled = new Set(today.map((a) => a.personId));
    const students = ((await store.get('presensi_students')) || []).filter((s) => s.statusAktif !== false);
    const missing = students.filter((s) => !handled.has(s.id));

    const records = missing.map((s) => ({
      id: newId('ATT'),
      tanggal: date,
      personId: s.id,
      tipePerson: 'siswa',
      nama: s.nama,
      kelas: s.kelas,
      jamMasuk: null,
      jamPulang: null,
      status: 'Alfa',
      metode: 'Otomatis (Sistem)',
      keterangan: `Tidak ada presensi hingga pukul ${batas} WIB`,
      waTerkirim: false,
      sistem: true
    }));

    if (records.length) {
      await store.set('presensi_attendance', mergeAttendance(attendance, records));
    }
    return { records, students: missing };
  });

  if (phase1.skippedReason) return skip(phase1.skippedReason);

  const result = {
    status: 'done',
    date,
    completed: true,
    created: phase1.records.length,
    whatsapp: 'off', // off | sending
    notified: 0,
    failed: 0,
    aborted: null
  };
  if (!phase1.records.length) return { result, sending: null };

  const wa = (await store.get('presensi_waconfig')) || {};
  const { token } = await resolveToken(store);
  if (!wa.autoSendAlfa || !token) return { result, sending: null };

  result.whatsapp = 'sending';
  const template = wa.templateAlfa || DEFAULT_TEMPLATE_ALFA;

  // Tahap 2: kirim WhatsApp satu per satu (di luar lock), flush log berkala.
  const sending = (async () => {
    let pendingLogs = [];
    let pendingSent = new Set();

    const flush = async () => {
      if (!pendingLogs.length) return;
      const logs = pendingLogs;
      const sent = pendingSent;
      pendingLogs = [];
      pendingSent = new Set();
      await withLock(async () => {
        const walogs = (await store.get('presensi_walogs')) || [];
        await store.set('presensi_walogs', mergeById(walogs, logs));
        if (sent.size) {
          const attendance = (await store.get('presensi_attendance')) || [];
          await store.set(
            'presensi_attendance',
            attendance.map((a) => (sent.has(a.id) ? { ...a, waTerkirim: true } : a))
          );
        }
      });
    };

    for (let i = 0; i < phase1.records.length; i++) {
      const record = phase1.records[i];
      const student = phase1.students[i];
      const log = await dispatchWa({
        type: 'alfa',
        rawTarget: student.phoneOrtu,
        nama: student.nama,
        kelas: student.kelas,
        message: fillTemplate(template, { nama: student.nama, kelas: student.kelas, jam: batas, tanggal: date })
      });

      pendingLogs.unshift(log);
      if (log.status === 'Terkirim') {
        result.notified += 1;
        pendingSent.add(record.id);
      } else {
        result.failed += 1;
      }

      if (pendingLogs.length >= 10) await flush();

      if (log.status === 'Gagal' && FATAL_WA_ERROR.test(log.keterangan || '')) {
        result.aborted = log.keterangan; // token salah / kuota habis: hentikan agar tidak gagal berulang
        break;
      }
      // Jeda antar pesan agar tidak dianggap spam (tidak perlu jika tidak ada pesan yang benar-benar dikirim).
      if (log.keterangan !== INVALID_NUMBER) await sleep(sleepMs);
    }

    await flush();
    return result;
  })();

  return { result, sending };
}

export function createAlfaScheduler(deps, { intervalMs = 60_000, sleepMs = 1500 } = {}) {
  let running = false;
  let doneDate = null;
  let timer = null;

  async function run({ manual = false, now = new Date() } = {}) {
    if (running) return { result: { status: 'busy', reason: 'Proses alfa sedang berjalan.' }, sending: null };
    running = true;
    try {
      const out = await execute(deps, { manual, now, doneDate, sleepMs });
      if (out.result.completed && !manual) doneDate = out.result.date;

      const release = () => { running = false; };
      if (out.sending) out.sending.then(release, release);
      else release();
      return out;
    } catch (err) {
      running = false;
      throw err;
    }
  }

  const logResult = (r) => {
    console.log(
      `Alfa otomatis ${r.date}: ${r.created} dicatat, ${r.notified} WA terkirim, ${r.failed} gagal` +
      `${r.aborted ? ` (WA dihentikan: ${r.aborted})` : ''}.`
    );
  };

  return {
    run,
    start() {
      timer = setInterval(() => {
        run().then(
          async ({ result, sending }) => {
            if (result.status !== 'done') return;
            if (sending) await sending.catch((err) => console.error('Pengiriman WA alfa gagal:', err));
            logResult(result);
          },
          (err) => console.error('Job alfa gagal:', err)
        );
      }, intervalMs);
      timer.unref?.();
    },
    stop() {
      if (timer) clearInterval(timer);
    }
  };
}
