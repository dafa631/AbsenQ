const API_BASE = 'http://localhost:3001/api';

export async function fetchAllData() {
  try {
    const res = await fetch(`${API_BASE}/data`);
    const json = await res.json();
    if (json.success) {
      return json.data;
    }
  } catch (err) {
    console.warn('Backend SQLite offline, falling back to localStorage.', err);
  }
  return null;
}

export async function saveDataKey(key, value) {
  try {
    await fetch(`${API_BASE}/data/${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value })
    });
  } catch (err) {
    console.warn(`Failed to sync key ${key} to backend SQLite.`, err);
  }
}
