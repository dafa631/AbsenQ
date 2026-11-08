// Integrasi Fonnte (https://docs.fonnte.com/api-send-message/)

export const WA_SECRET_KEY = 'system_wa_secret';

const FONNTE_URL = process.env.FONNTE_API_URL || 'https://api.fonnte.com/send';
const TOKEN_PATTERN = /^[^\s\x00-\x1f\x7f]{8,300}$/;

export const isValidToken = (token) => TOKEN_PATTERN.test(token);

// Token dari env (FONNTE_TOKEN) diutamakan, lalu token yang disimpan lewat halaman WA Gateway.
export async function resolveToken(store) {
  if (process.env.FONNTE_TOKEN) {
    return { token: process.env.FONNTE_TOKEN, source: 'env' };
  }
  const saved = await store.get(WA_SECRET_KEY);
  if (saved?.token) return { token: saved.token, source: 'store' };
  return { token: null, source: null };
}

export const tokenHint = (token) => (token ? token.slice(-4) : null);

// 08123456789 / +628123456789 / 8123456789 -> 628123456789. Mengembalikan null jika tidak valid.
export function normalizePhone(raw) {
  let digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith('8')) digits = `62${digits}`;
  return /^62\d{8,13}$/.test(digits) ? digits : null;
}

export const fillTemplate = (template, values) =>
  Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, value ?? ''),
    template || ''
  );

// Mengirim satu pesan. Tidak pernah melempar error; hasilnya { ok, detail | reason }.
// ok = true berarti pesan DITERIMA Fonnte (masuk antrean), bukan jaminan sudah dibaca penerima.
export async function sendFonnte(token, target, message) {
  const form = new FormData();
  form.append('target', target);
  form.append('message', message);
  form.append('countryCode', '0'); // nomor sudah dinormalisasi lengkap dengan kode negara

  let res;
  try {
    res = await fetch(FONNTE_URL, {
      method: 'POST',
      headers: { Authorization: token },
      body: form,
      signal: AbortSignal.timeout(10000)
    });
  } catch (err) {
    return {
      ok: false,
      reason: err.name === 'TimeoutError' ? 'Fonnte tidak merespons (timeout).' : 'Tidak dapat terhubung ke Fonnte.'
    };
  }

  let json = null;
  try {
    json = await res.json();
  } catch {
    // respons bukan JSON
  }

  // Fonnte memakai "status" saat sukses dan kadang "Status" saat gagal.
  const status = json?.status ?? json?.Status;
  if (res.ok && status === true) return { ok: true, detail: json.detail || 'success' };
  return { ok: false, reason: json?.reason || `Fonnte menolak permintaan (HTTP ${res.status}).` };
}
