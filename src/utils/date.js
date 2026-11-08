const pad = (n) => String(n).padStart(2, '0');

// Tanggal lokal perangkat dalam format YYYY-MM-DD.
// Tidak memakai toISOString() karena itu UTC, sehingga di WIB sebelum pukul 07:00
// hasilnya masih tanggal kemarin.
export function todayLocal(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function nowTimeLabel(date = new Date()) {
  return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}
