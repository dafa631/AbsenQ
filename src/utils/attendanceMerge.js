// Dipakai bersama oleh browser dan server (server/server.js mengimpor file ini).
// Data absensi, log WhatsApp, dan pengajuan izin hanya bertambah/berubah per ID, tidak pernah dihapus satu-satu,
// sehingga penulis yang datanya usang tidak boleh menghapus catatan yang dibuat pihak lain (mis. alfa otomatis).

// Alfa buatan sistem (job otomatis) ditandai sistem: true.
export const isSystemAlfa = (record) => record?.sistem === true && record?.status === 'Alfa';

// Gabungkan dua daftar berdasarkan `id`. Item pada `winner` menang jika id sama.
// Item yang hanya ada di `other` diletakkan di depan (data terbaru di atas).
// Mengembalikan `winner` apa adanya (referensi sama) jika tidak ada item baru.
export function mergeById(winner = [], other = []) {
  const winnerIds = new Set(winner.map((item) => item.id));
  const otherOnly = other.filter((item) => !winnerIds.has(item.id));
  return otherOnly.length ? [...otherOnly, ...winner] : winner;
}

// Jika seseorang sudah punya catatan nyata pada tanggal yang sama (Hadir, Sakit, Izin, dst.),
// buang alfa buatan sistem untuk orang/tanggal itu. Duplikat alfa sistem juga dibuang.
export function reconcileAttendance(list = []) {
  const keyOf = (r) => `${r.personId}|${r.tanggal}`;
  const hasReal = new Set();
  for (const r of list) {
    if (!isSystemAlfa(r)) hasReal.add(keyOf(r));
  }

  const seenAlfa = new Set();
  const result = list.filter((r) => {
    if (!isSystemAlfa(r)) return true;
    const key = keyOf(r);
    if (hasReal.has(key) || seenAlfa.has(key)) return false;
    seenAlfa.add(key);
    return true;
  });
  return result.length === list.length ? list : result;
}

export const mergeAttendance = (winner, other) => reconcileAttendance(mergeById(winner, other));
