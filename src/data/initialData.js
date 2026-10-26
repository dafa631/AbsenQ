export const INITIAL_SCHOOL_CONFIG = {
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
};

export const INITIAL_CLASSES_DETAIL = [];
export const INITIAL_CLASSES = [];
export const INITIAL_TEACHERS = [];
export const INITIAL_PETUGAS = [
  {
    id: 'USR-001',
    username: 'superadmin',
    email: 'admin@sman1teladan.sch.id',
    password: 'admin123',
    role: 'superadmin',
    nama: 'Super Administrator',
    guruId: null,
    statusAktif: true,
  }
];
export const INITIAL_STUDENTS = [];
export const INITIAL_ATTENDANCE = [];
export const INITIAL_HOLIDAYS = [];
export const INITIAL_WA_CONFIG = {
  autoSendMasuk: false,
  autoSendPulang: false,
  templateMasuk: 'Yth. Orang Tua/Wali {nama} ({kelas}), Ananda telah hadir di sekolah pada pukul {jam}. Terima kasih.',
  templatePulang: 'Yth. Orang Tua/Wali {nama} ({kelas}), Ananda telah meninggalkan sekolah pada pukul {jam}. Terima kasih.',
};
export const INITIAL_WA_LOGS = [];
export const INITIAL_ANNOUNCEMENTS = [];
export const INITIAL_SURAT_IZIN = [];
export const INITIAL_PENGAJUAN_IZIN = [];
