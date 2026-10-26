# PresensiQ - Sistem Presensi Sekolah QR Code & RFID

Aplikasi web presensi sekolah modern yang mengadopsi seluruh fitur dari repositori open-source `absensi-sekolah-qr-code` dengan antarmuka **Style Nomor 1 (Attio / Cal.com Minimalist Data-Dense Design)** dari [styles.refero.design](https://styles.refero.design/).

---

## 🔐 Halaman Login Akun Resmi

Aplikasi dilengkapi halaman login dengan sistem autentikasi multi-role:
* **Superadmin:**
  * Email: `@sman1teladadminan.sch.id`
  * Password: `admin123`
* **Petugas Piket:**
  * Email: `piket@sman1teladan.sch.id`
  * Password: `piket123`
* **Wali Kelas:**
  * Email: `walikelas@sman1teladan.sch.id`
  * Password: `wali123`

> Pengguna memasukkan email dan kata sandi secara manual. Tombol **Keluar (Logout)** tersedia di pojok kiri bawah Sidebar dan dropdown profil di header untuk mengakhiri sesi login.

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
   * Pengaturan API Key, Sender Device, dan URL Gateway.
   * Custom template pesan untuk presensi Masuk, Pulang, dan Alfa.
   * Simulasi pengiriman otomatis ke nomor orang tua/wali murid saat siswa scan berhasil.
   * Log riwayat pesan WhatsApp terkirim lengkap dengan status *Delivered*.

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

1. **Jalankan Development Server:**
   ```bash
   npm run dev
   ```
2. Buka browser Anda di `http://localhost:5173`.

3. **Build untuk Produksi:**
   ```bash
   npm run build
   ```

