const API_BASE = '/api';
const TOKEN_KEY = 'presensi_token';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// Sesi
// ---------------------------------------------------------------------------
export const getToken = () =>
  localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);

export function setToken(token, remember) {
  clearToken();
  (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}

// Mengakhiri sesi: hapus token dan cache data di browser, lalu muat ulang ke halaman login.
export function endSession() {
  clearToken();
  Object.keys(localStorage)
    .filter((k) => k.startsWith('presensi_'))
    .forEach((k) => localStorage.removeItem(k));
  window.location.reload();
}

let unauthorizedHandler = null;
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

// ---------------------------------------------------------------------------
// HTTP helper
// ---------------------------------------------------------------------------
async function request(method, url, { body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${url}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server.', 0);
  }

  let json = null;
  try {
    json = await res.json();
  } catch {
    // respons bukan JSON (mis. server mati di balik proxy)
  }

  if (!res.ok || !json || json.success === false) {
    if (res.status === 401 && token && unauthorizedHandler) unauthorizedHandler();
    throw new ApiError(json?.error || `Permintaan gagal (${res.status}).`, res.status);
  }
  return json;
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
export async function login(identifier, password, remember) {
  const json = await request('POST', '/login', {
    body: { identifier, password, remember },
    auth: false
  });
  setToken(json.token, remember);
  return json.user;
}

export async function fetchMe() {
  try {
    return (await request('GET', '/me')).user;
  } catch (err) {
    if (err.status === 0) return null; // offline: pakai data tersimpan
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Data aplikasi
// ---------------------------------------------------------------------------
// Snapshot data terakhir yang diketahui server. Dipakai agar kita tidak mengirim ulang
// data yang tidak berubah (dan tidak menimpa data server dengan cache lama).
const synced = new Map();

export async function fetchAllData() {
  try {
    const { data } = await request('GET', '/data');
    for (const [key, value] of Object.entries(data)) {
      synced.set(key, JSON.stringify(value));
    }
    return data;
  } catch (err) {
    console.warn('Backend tidak dapat dijangkau, memakai data tersimpan di browser.', err.message);
    return null;
  }
}

export async function saveDataKey(key, value) {
  if (!getToken()) return;
  const json = JSON.stringify(value);
  if (synced.get(key) === json) return;
  try {
    await request('POST', `/data/${key}`, { body: { value } });
    synced.set(key, json);
  } catch (err) {
    console.warn(`Gagal menyinkronkan ${key}:`, err.message);
  }
}

// Mengganti seluruh isi suatu key (restore/reset, Superadmin). Berbeda dengan saveDataKey yang
// digabung per ID di server untuk absensi, log WhatsApp, dan pengajuan izin.
export async function replaceDataKey(key, value) {
  if (!getToken()) return;
  try {
    await request('POST', `/data/${key}`, { body: { value, replace: true } });
    synced.set(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`Gagal mengganti data ${key}:`, err.message);
  }
}

// ---------------------------------------------------------------------------
// Alfa otomatis
// ---------------------------------------------------------------------------
// Mengembalikan { status: 'done' | 'skipped' | 'busy', reason?, created?, whatsapp? }
export const runAlfaNow = async () => (await request('POST', '/alfa/run')).data;

// ---------------------------------------------------------------------------
// WhatsApp Gateway (Fonnte). Token hanya disimpan & dipakai di server.
// ---------------------------------------------------------------------------
export const fetchWaConfig = async () => (await request('GET', '/wa/config')).data;
export const saveWaToken = async (token) => (await request('PUT', '/wa/config', { body: { token } })).data;
export const clearWaToken = async () => (await request('PUT', '/wa/config', { body: { clearToken: true } })).data;

// Mengembalikan { log } bila dikirim/gagal, atau { skipped: true } bila pengiriman otomatis nonaktif.
export const notifyWa = (payload) => request('POST', '/wa/notify', { body: payload });

export const sendWaTest = async (target, nama) =>
  (await request('POST', '/wa/test', { body: { target, nama } })).log;

// ---------------------------------------------------------------------------
// Akun petugas (Superadmin)
// ---------------------------------------------------------------------------
export const fetchPetugas = async () => (await request('GET', '/petugas')).data;
export const createPetugas = async (payload) => (await request('POST', '/petugas', { body: payload })).data;
export const updatePetugas = async (id, payload) =>
  (await request('PUT', `/petugas/${encodeURIComponent(id)}`, { body: payload })).data;
export const deletePetugas = async (id) =>
  (await request('DELETE', `/petugas/${encodeURIComponent(id)}`)).data;

// ---------------------------------------------------------------------------
// Portal publik (tanpa login)
// ---------------------------------------------------------------------------
export async function fetchPublicInfo() {
  try {
    return (await request('GET', '/public/info', { auth: false })).data;
  } catch {
    return null;
  }
}

export async function cekKehadiran(query) {
  return request('POST', '/public/cek-kehadiran', { body: { query }, auth: false });
}

export async function ajukanIzin(payload) {
  return request('POST', '/public/izin', { body: payload, auth: false });
}
