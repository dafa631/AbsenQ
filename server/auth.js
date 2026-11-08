import crypto from 'crypto';

export const SESSION_SECRET_KEY = 'system_session_secret';

const SHORT_TTL_MS = 12 * 60 * 60 * 1000;
const LONG_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const b64url = (input) => Buffer.from(input).toString('base64url');

export async function loadSessionSecret(store) {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  let secret = await store.get(SESSION_SECRET_KEY);
  if (!secret) {
    secret = crypto.randomBytes(48).toString('hex');
    await store.set(SESSION_SECRET_KEY, secret);
  }
  return secret;
}

export function signToken(secret, accountId, remember) {
  const payload = b64url(JSON.stringify({
    sub: accountId,
    exp: Date.now() + (remember ? LONG_TTL_MS : SHORT_TTL_MS)
  }));
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(secret, token) {
  if (typeof token !== 'string') return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;

  const expected = crypto.createHmac('sha256', secret).update(payload).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.sub || typeof data.exp !== 'number' || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

// Membatasi percobaan berulang (login, endpoint publik) per kunci.
export function createRateLimiter({ max, windowMs }) {
  const hits = new Map();

  const prune = (now) => {
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  };

  return {
    isBlocked(key) {
      const now = Date.now();
      const entry = hits.get(key);
      return Boolean(entry && entry.resetAt > now && entry.count >= max);
    },
    hit(key) {
      const now = Date.now();
      if (hits.size > 5000) prune(now);
      const entry = hits.get(key);
      if (!entry || entry.resetAt <= now) {
        hits.set(key, { count: 1, resetAt: now + windowMs });
      } else {
        entry.count += 1;
      }
    },
    reset(key) {
      hits.delete(key);
    }
  };
}

// Menentukan peran efektif & data sesi dari akun petugas.
// superadmin -> 'superadmin'; akun tertaut guru wali kelas -> 'walikelas';
// selain itu -> 'petugas'.
export function buildSessionUser(account, teachers = [], classesDetail = []) {
  const base = {
    id: account.id,
    username: account.username,
    email: account.email
  };

  if (account.role === 'superadmin') {
    return {
      ...base,
      name: account.nama || 'Super Administrator',
      role: 'superadmin',
      assignedClass: null,
      guruId: null,
      jabatan: 'Kepala Sekolah & Administrator Utama'
    };
  }

  if (account.guruId) {
    const guru = teachers.find((t) => t.id === account.guruId);
    const kelas = classesDetail.find((c) => c.waliKelasGuruId === account.guruId);
    const name = guru ? guru.nama : account.nama;

    if (kelas) {
      return {
        ...base,
        name,
        role: 'walikelas',
        assignedClass: kelas.nama,
        guruId: account.guruId,
        jabatan: `Wali Kelas ${kelas.nama}`
      };
    }
    return {
      ...base,
      name,
      role: 'petugas',
      assignedClass: null,
      guruId: account.guruId,
      jabatan: 'Guru Pengajar (Bukan Wali Kelas)'
    };
  }

  return {
    ...base,
    name: account.nama || 'Petugas Presensi',
    role: 'petugas',
    assignedClass: null,
    guruId: null,
    jabatan: 'Petugas Piket Gerbang'
  };
}
