import {
  DEFAULT_TEMPLATE_MASUK,
  DEFAULT_TEMPLATE_PULANG,
  DEFAULT_TEMPLATE_ALFA
} from './waDefaults';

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
  autoAlfa: false,
  jamBatasAlfa: '09:00',
};

export const INITIAL_CLASSES_DETAIL = [];
export const INITIAL_CLASSES = [];
export const INITIAL_TEACHERS = [];

export const INITIAL_STUDENTS = [];
export const INITIAL_ATTENDANCE = [];
export const INITIAL_HOLIDAYS = [];
export const INITIAL_WA_CONFIG = {
  autoSendMasuk: false,
  autoSendPulang: false,
  autoSendAlfa: false,
  templateMasuk: DEFAULT_TEMPLATE_MASUK,
  templatePulang: DEFAULT_TEMPLATE_PULANG,
  templateAlfa: DEFAULT_TEMPLATE_ALFA,
};
export const INITIAL_WA_LOGS = [];
export const INITIAL_ANNOUNCEMENTS = [];
export const INITIAL_SURAT_IZIN = [];
export const INITIAL_PENGAJUAN_IZIN = [];
