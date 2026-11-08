import React, { useState, useEffect, lazy, Suspense } from 'react';
import Sidebar from './components/Sidebar';
import TopNavbar from './components/TopNavbar';
import LoginPage from './components/LoginPage';

// Halaman & modal dimuat saat dibutuhkan agar bundle awal tetap kecil.
const KioskScanner = lazy(() => import('./components/KioskScanner'));
const DashboardOverview = lazy(() => import('./components/DashboardOverview'));
const DataSiswa = lazy(() => import('./components/DataSiswa'));
const DataGuru = lazy(() => import('./components/DataGuru'));
const DataKelas = lazy(() => import('./components/DataKelas'));
const DataPetugas = lazy(() => import('./components/DataPetugas'));
const PengajuanIzin = lazy(() => import('./components/PengajuanIzin'));
const RiwayatPresensi = lazy(() => import('./components/RiwayatPresensi'));
const HariLibur = lazy(() => import('./components/HariLibur'));
const WhatsAppGateway = lazy(() => import('./components/WhatsAppGateway'));
const RekapLaporan = lazy(() => import('./components/RekapLaporan'));
const QrCardModal = lazy(() => import('./components/QrCardModal'));
const ImportCsvModal = lazy(() => import('./components/ImportCsvModal'));
const KoreksiStatusModal = lazy(() => import('./components/KoreksiStatusModal'));
const PengaturanSekolah = lazy(() => import('./components/PengaturanSekolah'));
const GenerateQrMassal = lazy(() => import('./components/GenerateQrMassal'));
const BackupRestore = lazy(() => import('./components/BackupRestore'));

const PageFallback = () => (
  <div className="py-16 text-center text-xs font-semibold text-slate-400">Memuat halaman...</div>
);
import {
  getToken,
  endSession,
  setUnauthorizedHandler,
  fetchMe,
  fetchAllData,
  fetchPetugas,
  createPetugas,
  updatePetugas,
  deletePetugas,
  fetchPublicInfo,
  notifyWa,
  sendWaTest,
  replaceDataKey
} from './services/api';
import { useServerSync } from './hooks/useServerSync';
import { todayLocal } from './utils/date';
import { newId } from './utils/id';
import { mergeById, mergeAttendance, isSystemAlfa } from './utils/attendanceMerge';

import { 
  INITIAL_SCHOOL_CONFIG,
  INITIAL_STUDENTS, 
  INITIAL_TEACHERS, 
  INITIAL_CLASSES_DETAIL,
  INITIAL_CLASSES, 
  INITIAL_ATTENDANCE, 
  INITIAL_HOLIDAYS, 
  INITIAL_WA_CONFIG, 
  INITIAL_WA_LOGS,
  INITIAL_PENGAJUAN_IZIN
} from './data/initialData';


export default function App() {
  // Authentication State
  // Sesi hanya dianggap ada jika token masih tersimpan di browser.
  const [currentUser, setCurrentUser] = useState(() => {
    if (!getToken()) return null;
    const saved = localStorage.getItem('presensi_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [hydrated, setHydrated] = useState(false);
  const [publicInfo, setPublicInfo] = useState(null);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [userRole, setUserRole] = useState(() => {
    return currentUser ? currentUser.role : 'superadmin';
  });

  // Assigned class for Wali Kelas
  const [assignedClass, setAssignedClass] = useState(() => {
    return currentUser ? currentUser.assignedClass : null;
  });

  // Global School Settings State
  const [schoolConfig, setSchoolConfig] = useState(() => {
    const saved = localStorage.getItem('presensi_school_config');
    return saved ? JSON.parse(saved) : INITIAL_SCHOOL_CONFIG;
  });

  // Application Data States
  const [classesDetail, setClassesDetail] = useState(() => {
    const saved = localStorage.getItem('presensi_classes_detail');
    return saved ? JSON.parse(saved) : INITIAL_CLASSES_DETAIL;
  });

  const [teachers, setTeachers] = useState(() => {
    const saved = localStorage.getItem('presensi_teachers');
    return saved ? JSON.parse(saved) : INITIAL_TEACHERS;
  });

  // Daftar akun petugas hanya dimuat dari server untuk Superadmin (tanpa password).
  const [petugasList, setPetugasList] = useState([]);

  const [pengajuanIzinList, setPengajuanIzinList] = useState(() => {
    const saved = localStorage.getItem('presensi_pengajuan_izin');
    return saved ? JSON.parse(saved) : INITIAL_PENGAJUAN_IZIN;
  });

  const [students, setStudents] = useState(() => {
    const saved = localStorage.getItem('presensi_students');
    return saved ? JSON.parse(saved) : INITIAL_STUDENTS;
  });

  const [attendance, setAttendance] = useState(() => {
    const saved = localStorage.getItem('presensi_attendance');
    return saved ? JSON.parse(saved) : INITIAL_ATTENDANCE;
  });

  const [holidays, setHolidays] = useState(() => {
    const saved = localStorage.getItem('presensi_holidays');
    return saved ? JSON.parse(saved) : INITIAL_HOLIDAYS;
  });

  const [waConfig, setWaConfig] = useState(() => {
    const saved = localStorage.getItem('presensi_waconfig');
    return saved ? JSON.parse(saved) : INITIAL_WA_CONFIG;
  });

  const [waLogs, setWaLogs] = useState(() => {
    const saved = localStorage.getItem('presensi_walogs');
    return saved ? JSON.parse(saved) : INITIAL_WA_LOGS;
  });

  // Modal States
  const [qrCardModal, setQrCardModal] = useState({ open: false, person: null, role: 'siswa' });
  const [importCsvModalOpen, setImportCsvModalOpen] = useState(false);
  const [editingStatusItem, setEditingStatusItem] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const classesNames = classesDetail.map(c => c.nama);

  // Menerapkan data sesi dari server ke state aplikasi.
  const applyUser = (user) => {
    setCurrentUser(user);
    setUserRole(user.role);
    setAssignedClass(user.assignedClass);
  };

  // Memuat seluruh data dari server setelah sesi valid.
  const loadServerData = async (user) => {
    const data = await fetchAllData();
    if (!data) return;

    if (data.presensi_school_config) setSchoolConfig(data.presensi_school_config);
    if (data.presensi_classes_detail) setClassesDetail(data.presensi_classes_detail);
    if (data.presensi_teachers) setTeachers(data.presensi_teachers);
    if (data.presensi_pengajuan_izin) setPengajuanIzinList(data.presensi_pengajuan_izin);
    if (data.presensi_students) setStudents(data.presensi_students);
    if (data.presensi_attendance) setAttendance(data.presensi_attendance);
    if (data.presensi_holidays) setHolidays(data.presensi_holidays);
    if (data.presensi_waconfig) setWaConfig(data.presensi_waconfig);
    if (data.presensi_walogs) setWaLogs(data.presensi_walogs);

    if (user?.role === 'superadmin') {
      try {
        setPetugasList(await fetchPetugas());
      } catch (err) {
        console.warn('Gagal memuat daftar petugas:', err.message);
      }
    }
    setHydrated(true);
  };

  // Saat aplikasi dibuka: pulihkan sesi (jika ada token) atau muat info publik untuk halaman login.
  useEffect(() => {
    setUnauthorizedHandler(endSession);
    let cancelled = false;

    (async () => {
      if (!getToken()) {
        const info = await fetchPublicInfo();
        if (!cancelled && info) setPublicInfo(info);
        return;
      }

      let user = null;
      try {
        user = await fetchMe();
      } catch {
        return; // sesi tidak valid -> endSession sudah dipanggil
      }
      if (cancelled) return;
      if (user) applyUser(user);
      await loadServerData(user || currentUser);
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cache ke localStorage dan sinkronisasi ke server (aktif setelah data server termuat)
  const syncEnabled = hydrated && Boolean(currentUser);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('presensi_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('presensi_user');
    }
  }, [currentUser]);

  useServerSync('presensi_school_config', schoolConfig, syncEnabled);
  useServerSync('presensi_classes_detail', classesDetail, syncEnabled);
  useServerSync('presensi_teachers', teachers, syncEnabled);
  useServerSync('presensi_pengajuan_izin', pengajuanIzinList, syncEnabled);
  useServerSync('presensi_students', students, syncEnabled);
  useServerSync('presensi_attendance', attendance, syncEnabled);
  useServerSync('presensi_holidays', holidays, syncEnabled);
  useServerSync('presensi_waconfig', waConfig, syncEnabled);
  useServerSync('presensi_walogs', waLogs, syncEnabled);

  // Server juga menulis absensi (alfa otomatis), log WhatsApp, dan izin dari portal publik.
  // Ambil pembaruan itu secara berkala (hanya saat tab terlihat) dan gabungkan per ID.
  useEffect(() => {
    if (!syncEnabled) return undefined;

    const refresh = async () => {
      if (document.visibilityState !== 'visible') return;
      const data = await fetchAllData();
      if (!data) return;
      if (data.presensi_attendance) setAttendance(prev => mergeAttendance(prev, data.presensi_attendance));
      if (data.presensi_walogs) setWaLogs(prev => mergeById(prev, data.presensi_walogs));
      if (data.presensi_pengajuan_izin) setPengajuanIzinList(prev => mergeById(prev, data.presensi_pengajuan_izin));
    };

    const timer = setInterval(refresh, 60000);
    return () => clearInterval(timer);
  }, [syncEnabled]);

  // Toast Helper
  const showToast = (message) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Login & Logout Handlers
  const handleLogin = (user) => {
    applyUser(user);
    setActiveTab('dashboard');
    showToast(`Selamat datang, ${user.name}!`);
    loadServerData(user);
  };

  // Menghapus token & cache data di browser, lalu kembali ke halaman login.
  const handleLogout = () => {
    endSession();
  };

  // Class Management Handlers
  const handleAddClass = (newClass) => {
    setClassesDetail(prev => [...prev, newClass]);
    // If assigned to a teacher, update teacher's waliKelas
    if (newClass.waliKelasGuruId) {
      setTeachers(prev => prev.map(t => 
        t.id === newClass.waliKelasGuruId ? { ...t, waliKelas: newClass.nama } : t
      ));
    }
    showToast(`Kelas ${newClass.nama} berhasil ditambahkan!`);
  };

  const handleUpdateClass = (updatedClass) => {
    setClassesDetail(prev => prev.map(c => c.id === updatedClass.id ? updatedClass : c));
    
    // Update teacher association
    setTeachers(prev => prev.map(t => {
      if (t.id === updatedClass.waliKelasGuruId) {
        return { ...t, waliKelas: updatedClass.nama };
      }
      if (t.waliKelas === updatedClass.nama && t.id !== updatedClass.waliKelasGuruId) {
        return { ...t, waliKelas: null };
      }
      return t;
    }));

    showToast(`Wali kelas untuk ${updatedClass.nama} berhasil diperbarui!`);
  };

  const handleDeleteClass = (id) => {
    const cls = classesDetail.find(c => c.id === id);
    if (cls && cls.waliKelasGuruId) {
      setTeachers(prev => prev.map(t => 
        t.id === cls.waliKelasGuruId ? { ...t, waliKelas: null } : t
      ));
    }
    setClassesDetail(prev => prev.filter(c => c.id !== id));
    showToast(`Kelas telah dihapus.`);
  };

  // Petugas Management Handlers
  // Operasi akun dijalankan di server (hash password, validasi, ID). Error dilempar ke form.
  const handleAddPetugas = async (payload) => {
    setPetugasList(await createPetugas(payload));
    showToast(`Akun petugas @${payload.username} berhasil dibuat!`);
  };

  const handleUpdatePetugas = async (id, payload) => {
    setPetugasList(await updatePetugas(id, payload));
    showToast(`Akun petugas @${payload.username} diperbarui!`);
  };

  const handleDeletePetugas = async (id) => {
    try {
      setPetugasList(await deletePetugas(id));
      showToast('Akun petugas telah dihapus.');
    } catch (err) {
      showToast(err.message);
    }
  };

  // Review Pengajuan Izin
  const handleApproveIzin = (izinId, catatan) => {
    const izin = pengajuanIzinList.find(p => p.id === izinId);
    if (!izin) return;

    // Update izin status
    setPengajuanIzinList(prev => prev.map(p => 
      p.id === izinId ? { ...p, status: 'Disetujui', catatanWali: catatan } : p
    ));

    // Update or Insert in attendance
    const today = todayLocal();
    const existingAtt = attendance.find(a => a.personId === izin.studentId && a.tanggal === today);

    if (existingAtt) {
      setAttendance(prev => prev.map(a => 
        a.id === existingAtt.id 
          ? { ...a, status: izin.tipe, keterangan: `Pengajuan disetujui: ${catatan}`, metode: 'Persetujuan Wali Kelas' } 
          : a
      ));
    } else {
      const newAtt = {
        id: newId('ATT'),
        tanggal: today,
        personId: izin.studentId,
        tipePerson: 'siswa',
        nama: izin.nama,
        kelas: izin.kelas,
        jamMasuk: null,
        jamPulang: null,
        status: izin.tipe,
        metode: 'Persetujuan Wali Kelas',
        keterangan: `Pengajuan disetujui: ${catatan}`,
        waTerkirim: false,
      };
      setAttendance(prev => [newAtt, ...prev]);
    }

    // Notifikasi WhatsApp ke wali murid (dilewati otomatis bila WhatsApp belum dikonfigurasi)
    sendWaNotification({
      type: 'izin',
      personId: izin.studentId,
      tipePerson: 'siswa',
      jenis: izin.tipe,
      catatan
    }).then(result => {
      if (result.status === 'Terkirim') markAttendanceWaSent(izin.studentId, today);
      else if (result.status === 'Gagal') showToast(`Izin disetujui, tetapi WhatsApp gagal terkirim: ${result.error}`);
    });

    showToast(`Pengajuan ${izin.tipe} ${izin.nama} telah disetujui.`);
  };

  const handleRejectIzin = (izinId, catatan) => {
    setPengajuanIzinList(prev => prev.map(p => 
      p.id === izinId ? { ...p, status: 'Ditolak', catatanWali: catatan } : p
    ));
    showToast(`Pengajuan izin ditolak.`);
  };

  // Meminta server mengirim WhatsApp (Fonnte) dan mencatat log dengan status sebenarnya.
  // Resolve: { status: 'off' | 'Terkirim' | 'Gagal', error?, target? }
  const sendWaNotification = async (payload) => {
    try {
      const res = await notifyWa(payload);
      if (!res.log) return { status: 'off' };
      setWaLogs(prev => [res.log, ...prev]);
      return { status: res.log.status, error: res.log.keterangan, target: res.log.target };
    } catch (err) {
      return { status: 'Gagal', error: err.message };
    }
  };

  const markAttendanceWaSent = (personId, tanggal) => {
    setAttendance(prev => prev.map(a =>
      a.personId === personId && a.tanggal === tanggal ? { ...a, waTerkirim: true } : a
    ));
  };

  // Notifikasi presensi dari kiosk, sesuai pengaturan kirim otomatis masuk/pulang.
  const dispatchAttendanceWa = async (record, tanggal) => {
    const enabled = record.scanType === 'masuk' ? waConfig.autoSendMasuk : waConfig.autoSendPulang;
    if (!enabled) return { status: 'off' };

    const result = await sendWaNotification({
      type: record.scanType,
      personId: record.personId,
      tipePerson: record.tipePerson,
      jam: record.jam,
      tanggal
    });
    if (result.status === 'Terkirim') markAttendanceWaSent(record.personId, tanggal);
    return result;
  };

  const handleRecordAttendance = (record) => {
    const today = todayLocal();
    
    // Check if already recorded today for this person & scanType
    const existing = attendance.find(a => a.tanggal === today && a.personId === record.personId);

    // Siswa yang sudah dicatat alfa otomatis lalu scan masuk: ubah catatan alfa itu menjadi Hadir.
    if (existing && isSystemAlfa(existing) && record.scanType === 'masuk') {
      setAttendance(prev => prev.map(a => a.id === existing.id
        ? {
            ...a,
            status: 'Hadir',
            jamMasuk: record.jam,
            metode: record.metode,
            keterangan: 'Terlambat Masuk (setelah batas alfa)',
            sistem: false,
            waTerkirim: false
          }
        : a
      ));
      const wa = dispatchAttendanceWa(record, today);
      showToast(`Presensi ${record.nama} berhasil dicatat (alfa otomatis dikoreksi).`);
      return { success: true, wa };
    }

    if (existing) {
      if (record.scanType === 'masuk' && existing.jamMasuk) {
        return { success: false, message: `${record.nama} sudah melakukan presensi MASUK hari ini pada pukul ${existing.jamMasuk}!` };
      }
      if (record.scanType === 'pulang' && existing.jamPulang) {
        return { success: false, message: `${record.nama} sudah melakukan presensi PULANG hari ini pada pukul ${existing.jamPulang}!` };
      }
      // If scanning pulang and existing has masuk but no pulang, update it
      if (record.scanType === 'pulang' && !existing.jamPulang) {
        setAttendance(prev => prev.map(a => a.id === existing.id ? { ...a, jamPulang: record.jam } : a));
        const wa = dispatchAttendanceWa(record, today);
        showToast(`Presensi Pulang ${record.nama} berhasil dicatat!`);
        return { success: true, wa };
      }
    }

    const newEntry = {
      id: newId('ATT'),
      tanggal: today,
      personId: record.personId,
      tipePerson: record.tipePerson,
      nama: record.nama,
      kelas: record.kelas,
      jamMasuk: record.scanType === 'masuk' ? record.jam : null,
      jamPulang: record.scanType === 'pulang' ? record.jam : null,
      status: 'Hadir',
      metode: record.metode,
      keterangan: record.isLate ? 'Terlambat Masuk' : 'Tepat Waktu',
      waTerkirim: false,
    };

    setAttendance(prev => [newEntry, ...prev]);

    const wa = dispatchAttendanceWa(record, today);

    showToast(`Presensi ${record.nama} berhasil dicatat!`);
    return { success: true, wa };
  };

  // Student CRUD
  const handleAddStudent = (student) => {
    setStudents(prev => [student, ...prev]);
    showToast(`Siswa ${student.nama} berhasil ditambahkan!`);
  };

  const handleUpdateStudent = (updated) => {
    setStudents(prev => prev.map(s => s.id === updated.id ? updated : s));
    showToast(`Data siswa ${updated.nama} diperbarui!`);
  };

  const handleDeleteStudent = (id) => {
    setStudents(prev => prev.filter(s => s.id !== id));
    showToast(`Data siswa telah dihapus.`);
  };

  const handleImportStudents = (newStudents) => {
    setStudents(prev => [...newStudents, ...prev]);
    showToast(`Berhasil mengimpor ${newStudents.length} siswa!`);
  };

  // Teacher CRUD
  const handleAddTeacher = (teacher) => {
    setTeachers(prev => [teacher, ...prev]);
    showToast(`Guru ${teacher.nama} berhasil ditambahkan!`);
  };

  const handleUpdateTeacher = (updated) => {
    setTeachers(prev => prev.map(t => t.id === updated.id ? updated : t));
    showToast(`Data guru ${updated.nama} diperbarui!`);
  };

  const handleDeleteTeacher = (id) => {
    setTeachers(prev => prev.filter(t => t.id !== id));
    showToast(`Data guru telah dihapus.`);
  };

  // Attendance Status Correction
  const handleSaveStatusCorrection = (updatedItem) => {
    // waTerkirim pada form berarti "kirim konfirmasi"; nilainya diperbarui sesuai hasil pengiriman.
    const wantsWa = Boolean(updatedItem.waTerkirim);
    setAttendance(prev => prev.map(a =>
      a.id === updatedItem.id ? { ...updatedItem, waTerkirim: false } : a
    ));

    showToast(`Status kehadiran ${updatedItem.nama} berhasil diubah ke ${updatedItem.status}!`);

    if (!wantsWa) return;
    sendWaNotification({
      type: 'koreksi',
      personId: updatedItem.personId,
      tipePerson: updatedItem.tipePerson,
      status: updatedItem.status,
      keterangan: updatedItem.keterangan
    }).then(result => {
      if (result.status === 'Terkirim') {
        setAttendance(prev => prev.map(a => a.id === updatedItem.id ? { ...a, waTerkirim: true } : a));
        showToast(`Konfirmasi WhatsApp untuk ${updatedItem.nama} terkirim.`);
      } else if (result.status === 'Gagal') {
        showToast(`WhatsApp gagal terkirim: ${result.error}`);
      }
    });
  };

  // Holidays
  const handleAddHoliday = (holiday) => {
    setHolidays(prev => [...prev, holiday]);
    showToast(`Hari libur berhasil ditambahkan.`);
  };

  const handleDeleteHoliday = (id) => {
    setHolidays(prev => prev.filter(h => h.id !== id));
    showToast(`Hari libur dihapus.`);
  };

  // WhatsApp Test Send: mengirim pesan nyata lewat server, mengembalikan log hasilnya
  const handleSendTestWa = async (testData) => {
    const log = await sendWaTest(testData.target, testData.nama);
    setWaLogs(prev => [log, ...prev]);
    return log;
  };

  // Backup Data Generator
  const handleExportBackup = () => {
    return {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      presensi_school_config: schoolConfig,
      presensi_classes_detail: classesDetail,
      presensi_teachers: teachers,
      presensi_students: students,
      presensi_attendance: attendance,
      presensi_pengajuan_izin: pengajuanIzinList,
      presensi_holidays: holidays,
      presensi_waconfig: waConfig,
      presensi_walogs: waLogs
    };
  };

  // Restore Data Processor
  const handleImportRestore = (data) => {
    if (data.presensi_school_config) setSchoolConfig(data.presensi_school_config);
    if (data.presensi_classes_detail) setClassesDetail(data.presensi_classes_detail);
    if (data.presensi_teachers) setTeachers(data.presensi_teachers);
    if (data.presensi_students) setStudents(data.presensi_students);
    if (data.presensi_attendance) {
      setAttendance(data.presensi_attendance);
      replaceDataKey('presensi_attendance', data.presensi_attendance);
    }
    if (data.presensi_pengajuan_izin) {
      setPengajuanIzinList(data.presensi_pengajuan_izin);
      replaceDataKey('presensi_pengajuan_izin', data.presensi_pengajuan_izin);
    }
    if (data.presensi_holidays) setHolidays(data.presensi_holidays);
    if (data.presensi_waconfig) setWaConfig(data.presensi_waconfig);
    if (data.presensi_walogs) {
      setWaLogs(data.presensi_walogs);
      replaceDataKey('presensi_walogs', data.presensi_walogs);
    }
    showToast('Seluruh data berhasil dipulihkan dari cadangan!');
    return true;
  };

  // Reset to Factory Default
  const handleResetFactory = () => {
    setSchoolConfig(INITIAL_SCHOOL_CONFIG);
    setClassesDetail(INITIAL_CLASSES_DETAIL);
    setTeachers(INITIAL_TEACHERS);
    setStudents(INITIAL_STUDENTS);
    setAttendance(INITIAL_ATTENDANCE);
    setPengajuanIzinList(INITIAL_PENGAJUAN_IZIN);
    setHolidays(INITIAL_HOLIDAYS);
    setWaConfig(INITIAL_WA_CONFIG);
    setWaLogs(INITIAL_WA_LOGS);
    replaceDataKey('presensi_attendance', INITIAL_ATTENDANCE);
    replaceDataKey('presensi_pengajuan_izin', INITIAL_PENGAJUAN_IZIN);
    replaceDataKey('presensi_walogs', INITIAL_WA_LOGS);
    showToast('Sistem dikembalikan ke pengaturan default!');
  };

  // If user is not logged in, render Login Page
  if (!currentUser) {
    return (
      <>
        <LoginPage 
          onLogin={handleLogin} 
          classesDetail={publicInfo?.classes || []}
          schoolConfig={publicInfo?.schoolConfig || schoolConfig}
        />
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2 animate-in slide-in-from-bottom-3">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>{toastMessage}</span>
          </div>
        )}
      </>
    );
  }

  // Count pending izin
  const pendingIzinCount = pengajuanIzinList.filter(p => {
    const matchesClass = userRole === 'walikelas' && assignedClass ? p.kelas === assignedClass : true;
    return matchesClass && p.status === 'Menunggu Review';
  }).length;

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Sidebar Navigation */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        userRole={userRole} 
        currentUser={currentUser}
        assignedClass={assignedClass}
        onLogout={handleLogout}
        pendingIzinCount={pendingIzinCount}
        schoolConfig={schoolConfig}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <TopNavbar 
          userRole={userRole} 
          setUserRole={setUserRole} 
          onOpenScanner={() => setActiveTab('scanner')} 
          waStatus={true}
          currentUser={currentUser}
          onLogout={handleLogout}
          onToggleMobileSidebar={() => setMobileSidebarOpen(prev => !prev)}
        />

        <main className="flex-1 p-3.5 sm:p-6 max-w-7xl w-full mx-auto">
          <Suspense fallback={<PageFallback />}>
          {activeTab === 'dashboard' && (
            <DashboardOverview 
              students={students} 
              attendance={attendance} 
              onNavigate={setActiveTab} 
              userRole={userRole}
              assignedClass={assignedClass}
              onOpenEditStatus={(att) => setEditingStatusItem(att)}
              pengajuanIzinList={pengajuanIzinList}
              schoolConfig={schoolConfig}
            />
          )}

          {activeTab === 'scanner' && (
            <KioskScanner 
              students={students} 
              teachers={teachers} 
              onRecordAttendance={handleRecordAttendance} 
              waConfig={waConfig}
              onClose={() => setActiveTab('dashboard')}
              schoolConfig={schoolConfig}
            />
          )}

          {activeTab === 'presensi' && (
            <RiwayatPresensi 
              attendance={attendance} 
              classes={classesNames} 
              onOpenEditStatus={(att) => setEditingStatusItem(att)}
              userRole={userRole}
              assignedClass={assignedClass}
            />
          )}

          {activeTab === 'pengajuan' && (
            <PengajuanIzin 
              pengajuanList={pengajuanIzinList} 
              onApprove={handleApproveIzin} 
              onReject={handleRejectIzin} 
              userRole={userRole} 
              assignedClass={assignedClass} 
            />
          )}

          {activeTab === 'siswa' && (
            <DataSiswa 
              students={students} 
              classes={classesNames} 
              onAddStudent={handleAddStudent} 
              onUpdateStudent={handleUpdateStudent} 
              onDeleteStudent={handleDeleteStudent} 
              onOpenQrCard={(student, role) => setQrCardModal({ open: true, person: student, role })}
              onOpenImportCsv={() => setImportCsvModalOpen(true)}
              userRole={userRole}
              assignedClass={assignedClass}
            />
          )}

          {activeTab === 'generateqr' && userRole === 'superadmin' && (
            <GenerateQrMassal 
              students={students}
              teachers={teachers}
              classes={classesNames}
              onNavigate={setActiveTab}
              schoolConfig={schoolConfig}
              userRole={userRole}
            />
          )}

          {activeTab === 'kelas' && (
            <DataKelas 
              classesDetail={classesDetail} 
              teachers={teachers} 
              onAddClass={handleAddClass} 
              onUpdateClass={handleUpdateClass} 
              onDeleteClass={handleDeleteClass} 
            />
          )}

          {activeTab === 'guru' && userRole === 'superadmin' && (
            <DataGuru 
              teachers={teachers} 
              classes={classesNames} 
              onAddTeacher={handleAddTeacher} 
              onUpdateTeacher={handleUpdateTeacher} 
              onDeleteTeacher={handleDeleteTeacher} 
              onOpenQrCard={(teacher, role) => setQrCardModal({ open: true, person: teacher, role })}
            />
          )}

          {activeTab === 'petugas' && (
            <DataPetugas 
              petugasList={petugasList} 
              teachers={teachers} 
              onAddPetugas={handleAddPetugas} 
              onUpdatePetugas={handleUpdatePetugas} 
              onDeletePetugas={handleDeletePetugas} 
            />
          )}

          {activeTab === 'harilibur' && (
            <HariLibur 
              holidays={holidays} 
              onAddHoliday={handleAddHoliday} 
              onDeleteHoliday={handleDeleteHoliday} 
              onBulkAddHolidays={(newHolidays) => {
                setHolidays(prev => [...prev, ...newHolidays]);
                showToast(`${newHolidays.length} hari libur berhasil digenerate!`);
              }}
            />
          )}

          {activeTab === 'whatsapp' && (
            <WhatsAppGateway 
              waConfig={waConfig} 
              onSaveConfig={(cfg) => setWaConfig(cfg)} 
              waLogs={waLogs} 
              onSendTestWa={handleSendTestWa}
            />
          )}

          {activeTab === 'laporan' && (
            <RekapLaporan 
              students={students} 
              teachers={teachers}
              attendance={attendance} 
              classes={classesNames} 
              userRole={userRole}
              assignedClass={assignedClass}
              schoolConfig={schoolConfig}
            />
          )}

          {activeTab === 'backup' && userRole === 'superadmin' && (
            <BackupRestore 
              onBackup={handleExportBackup}
              onRestore={handleImportRestore}
              onResetFactory={handleResetFactory}
              schoolConfig={schoolConfig}
              stats={{
                totalSiswa: students.length,
                totalGuru: teachers.length,
                totalPresensi: attendance.length,
                totalIzin: pengajuanIzinList.length
              }}
            />
          )}

          {activeTab === 'pengaturan' && userRole === 'superadmin' && (
            <PengaturanSekolah 
              schoolConfig={schoolConfig}
              onSaveConfig={(newConfig) => {
                setSchoolConfig(newConfig);
                showToast('Pengaturan umum sekolah berhasil disimpan!');
              }}
            />
          )}
          </Suspense>
        </main>
      </div>

      {/* MODALS */}
      <Suspense fallback={null}>
      {qrCardModal.open && qrCardModal.person && (
        <QrCardModal 
          person={qrCardModal.person} 
          role={qrCardModal.role} 
          onClose={() => setQrCardModal({ open: false, person: null, role: 'siswa' })}
          schoolConfig={schoolConfig}
        />
      )}

      {importCsvModalOpen && (
        <ImportCsvModal 
          onImportSuccess={handleImportStudents} 
          onClose={() => setImportCsvModalOpen(false)}
        />
      )}

      {editingStatusItem && (
        <KoreksiStatusModal 
          attendanceItem={editingStatusItem} 
          onSave={handleSaveStatusCorrection} 
          onClose={() => setEditingStatusItem(null)}
        />
      )}

      </Suspense>

      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2 animate-in slide-in-from-bottom-3">
          <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
