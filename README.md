# PresensiQ - Sistem Presensi Sekolah QR Code & RFID

Aplikasi web presensi sekolah modern yang mengadopsi seluruh fitur dari repositori open-source `absensi-sekolah-qr-code` dengan antarmuka **Style Nomor 1 (Attio / Cal.com Minimalist Data-Dense Design)** dari [styles.refero.design](https://styles.refero.design/).

---

## 🔐 Halaman Login Akun Resmi

Aplikasi dilengkapi halaman login dengan sistem autentikasi multi-role:
* **Superadmin (akun bawaan):**
  * Username: `superadmin` atau Email: `admin@sman1teladan.sch.id`
  * Password: `admin123`

> Akun Petugas Piket dan Wali Kelas dibuat oleh Superadmin lewat menu **Data Petugas**. Akun yang ditautkan ke data guru yang menjadi wali kelas otomatis masuk sebagai Wali Kelas.

> Pengguna memasukkan username/email dan kata sandi secara manual. Tombol **Keluar (Logout)** tersedia di pojok kiri bawah Sidebar dan dropdown profil di header untuk mengakhiri sesi login.

---

## 🎨 Karakteristik Style (Attio / Cal.com)
* **Kerapian & Kepadatan Data (*Data-Dense*):** Tabel data presensi, siswa, dan guru dengan *subtle borders* (`border-slate-200/80`), *sticky headers*, serta hover baris halus.
* **Tipografi Modern:** Menggunakan *Plus Jakarta Sans* & *Inter*, dipadukan dengan font *JetBrains Mono* untuk NISN, NIP, jam, dan UID RFID.
* **Palet Status Elegan:**
  * **Hadir:** `bg-emerald-50 text-emerald-700 border-emerald-200`
  * **Sakit:** `bg-amber-50 text-amber-700 border-amber-200`
  * **Izin:** `bg-sky-50 text-sky-700 border-sky-200`
  * **Dispensasi:** `bg-purple-50 text-purple-700 border-purple-200`
  * **Alfa:** `bg-rose-50 text-rose-700 border-rose-200`
* **Command Bar & Shortcut:** Pencarian cepat ala `⌘K` / `/` di top navigation.

---

## 🚀 Fitur yang Telah Diterapkan

1. **Terminal Scanner Presensi Real-Time:**
   * **Kamera Live (Webcam QR Scanner):** Pemindaian QR Code siswa/guru secara langsung menggunakan webcam/kamera laptop atau HP.
   * **Simulasi & Input RFID Tap:** Mendukung pemindaian kartu RFID fisik maupun simulasi UID instan.
   * **Input Barcode Gun / Manual:** Mendukung alat scan barcode USB.
   * **Audio & Visual Feedback:** Dilengkapi suara *chime* melodis berbasis Web Audio API dan efek partikel confetti saat presensi berhasil.
   * **Mode Presensi Masuk & Pulang.**

2. **Integrasi & Notifikasi WhatsApp Gateway (Fonnte):**
   * Pengiriman nyata lewat API Fonnte (`https://api.fonnte.com/send`), dilakukan dari server.
   * Token device Fonnte diisi Superadmin di halaman WhatsApp Gateway (disimpan di server, tidak pernah dikirim balik ke browser) atau lewat variabel `FONNTE_TOKEN`.
   * Custom template pesan untuk presensi Masuk dan Pulang (variabel `{nama}`, `{kelas}`, `{jam}`, `{tanggal}`), kirim otomatis dapat diaktifkan terpisah untuk masuk dan pulang.
   * Notifikasi juga dikirim saat izin disetujui, saat koreksi status (opsional), dan saat siswa dicatat Alfa.
   * Pesan Alfa memakai template tersendiri (`{nama}`, `{kelas}`, `{jam}` = batas jam alfa, `{tanggal}`).
   * Nomor `08xx`/`+62xx` dinormalisasi otomatis ke `628xx`.
   * Log riwayat mencatat status sebenarnya: *Terkirim* (diterima Fonnte) atau *Gagal* beserta alasannya. Log lama bertanda *Simulasi*.

3. **Generator & Cetak Kartu Pelajar (QR Code ID Card):**
   * Pembuatan QR code unik secara instan untuk tiap siswa dan guru.
   * Kartu identitas presensi siap cetak (*Print Ready*) berstandar sekolah resmi.

4. **Multi-Role & Hak Akses (Dashboard Switcher):**
   * **Superadmin:** Akses menyeluruh ke semua modul, WhatsApp API, dan kalender libur.
   * **Petugas Piket:** Akses operasional Kiosk Scanner, monitoring harian, dan koreksi status.
   * **Wali Kelas:** Akses terfokus untuk monitoring rombel kelas binaan (misal: XII MIPA 1).

5. **Manajemen Data Master (CRUD):**
   * Data Siswa (NISN, Nama, Rombel, Kontak Ortu, Foto, Tag RFID).
   * Data Guru (NIP, Nama, Mapel, Tugas Wali Kelas, No. HP).
   * Modal form tambah, edit, dan hapus data.

6. **Koreksi & Ubah Status Kehadiran:**
   * Memungkinkan petugas/wali kelas mengubah status alfa/belum absen menjadi Sakit, Izin, atau Dispensasi disertai catatan surat dokter dan opsi pengiriman konfirmasi via WhatsApp.

7. **Import Data Massal (CSV):**
   * Upload file `.csv` dengan fitur unduh template resmi serta tabel verifikasi sebelum data disimpan ke database lokal.

8. **Manajemen Hari Libur & Kalender Akademik:**
   * Menentukan tanggal libur nasional/sekolah agar sistem tidak mencatat kehadiran sebagai alfa otomatis.

9. **Rekapitulasi & Cetak Laporan (PDF Ready):**
   * Ringkasan absensi bulanan lengkap dengan perhitungan persentase kehadiran per siswa.
   * Kop surat dinas pendidikan resmi, stempel, dan kolom tanda tangan Kepala Sekolah serta Wali Kelas yang dioptimasi untuk cetak/simpan PDF (`Ctrl + P`).

---

## 💻 Cara Menjalankan Aplikasi

Pastikan Node.js telah terpasang di komputer Anda.

1. **Jalankan Development Server** (frontend Vite + backend Express):
   ```bash
   npm run dev
   ```
2. Buka browser Anda di `http://localhost:5173`. Permintaan `/api` diteruskan otomatis ke backend (`localhost:3001`).

3. **Build & jalankan untuk Produksi:**
   ```bash
   npm run build
   npm start
   ```
   Server Express menyajikan folder `dist` sekaligus API di port `PORT` (default `3001`).

### Alfa Otomatis
Diatur Superadmin di **Pengaturan Umum Sekolah** (nonaktif secara bawaan). Server mengecek tiap menit (waktu WIB):
* Berjalan hanya pada hari kerja sekolah dan bukan hari libur, setelah **Batas Jam Alfa**.
* Siswa aktif yang belum punya catatan presensi hari itu (hadir/sakit/izin/dispensasi) dicatat **Alfa** (`metode: Otomatis (Sistem)`).
* **Pengaman:** bila belum ada satu pun presensi masuk hari itu, proses dilewati (mis. hari tidak efektif yang belum didaftarkan sebagai libur).
* Siswa yang scan masuk setelah dicatat alfa otomatis dikoreksi menjadi *Hadir (terlambat)*; izin yang disetujui mengubah alfa menjadi Sakit/Izin.
* Pesan WhatsApp ke orang tua dikirim bila "Kirim Otomatis saat Dicatat Alfa" aktif dan token Fonnte terpasang (jeda 1,5 detik per pesan; berhenti bila token salah atau kuota habis).
* Tombol **Catat Alfa Sekarang** menjalankannya manual (melewati batas jam, tetap menghormati hari kerja & libur).
* Hanya siswa yang dialfakan otomatis; guru tidak.

### Penyimpanan Data
* **MySQL** dipakai jika variabel `MYSQLHOST`/`DB_HOST` (dll.) diset. Jika diset tetapi koneksi gagal, server berhenti dengan error.
* **Tanpa konfigurasi MySQL**, server mencoba MySQL lokal; bila tidak tersedia otomatis memakai file `server/data/store.json` (cukup untuk pengembangan lokal). Paksa mode file dengan `STORAGE=file`.

### Variabel Lingkungan
| Variabel | Fungsi |
| --- | --- |
| `SESSION_SECRET` | Kunci penandatangan token login. Bila kosong, dibuat otomatis dan disimpan di penyimpanan data. |
| `ADMIN_PASSWORD`, `ADMIN_EMAIL` | Password/email superadmin bawaan saat pertama kali dibuat (default `admin123`). Password tidak direset pada restart berikutnya. |
| `FONNTE_TOKEN` | Token device Fonnte. Bila diset, dipakai lebih dulu dan tidak bisa diubah dari halaman WhatsApp Gateway. |
| `PORT` | Port server (default `3001`). |

### Keamanan
* Login diverifikasi di server; token sesi dikirim sebagai `Authorization: Bearer`. Daftar akun & hash password tidak pernah dikirim ke browser.
* Seluruh data aplikasi (`/api/data`) wajib login, dengan hak tulis per peran. Manajemen akun hanya untuk Superadmin.
* Portal publik di halaman login hanya melalui endpoint terbatas: cek kehadiran (NISN atau nama lengkap) dan pengajuan izin.

