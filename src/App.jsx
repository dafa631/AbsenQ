import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import TopNavbar from './components/TopNavbar';
import KioskScanner from './components/KioskScanner';
import DashboardOverview from './components/DashboardOverview';
import DataSiswa from './components/DataSiswa';
import DataGuru from './components/DataGuru';
import DataKelas from './components/DataKelas';
import DataPetugas from './components/DataPetugas';
import PengajuanIzin from './components/PengajuanIzin';
import RiwayatPresensi from './components/RiwayatPresensi';
import HariLibur from './components/HariLibur';
import WhatsAppGateway from './components/WhatsAppGateway';
import RekapLaporan from './components/RekapLaporan';
import QrCardModal from './components/QrCardModal';
import ImportCsvModal from './components/ImportCsvModal';
import KoreksiStatusModal from './components/KoreksiStatusModal';
import LoginPage from './components/LoginPage';
import PengaturanSekolah from './components/PengaturanSekolah';
import GenerateQrMassal from './components/GenerateQrMassal';
import BackupRestore from './components/BackupRestore';
import { fetchAllData, saveDataKey } from './services/api';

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
  INITIAL_PETUGAS,
  INITIAL_PENGAJUAN_IZIN
} from './data/initialData';

export default function App() {
  // Authentication State
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('presensi_user');
    return saved ? JSON.parse(saved) : null;
  });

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

  const [petugasList, setPetugasList] = useState(() => {
    const saved = localStorage.getItem('presensi_petugas_list');
    return saved ? JSON.parse(saved) : INITIAL_PETUGAS;
  });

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

  // Fetch from backend SQLite on mount
  useEffect(() => {
    fetchAllData().then(data => {
      if (data) {
        if (data.presensi_user !== undefined) setCurrentUser(data.presensi_user);
        if (data.presensi_school_config) setSchoolConfig(data.presensi_school_config);
        if (data.presensi_classes_detail) setClassesDetail(data.presensi_classes_detail);
        if (data.presensi_teachers) setTeachers(data.presensi_teachers);
        if (data.presensi_petugas_list) setPetugasList(data.presensi_petugas_list);
        if (data.presensi_pengajuan_izin) setPengajuanIzinList(data.presensi_pengajuan_izin);
        if (data.presensi_students) setStudents(data.presensi_students);
        if (data.presensi_attendance) setAttendance(data.presensi_attendance);
        if (data.presensi_holidays) setHolidays(data.presensi_holidays);
        if (data.presensi_waconfig) setWaConfig(data.presensi_waconfig);
        if (data.presensi_walogs) setWaLogs(data.presensi_walogs);
      }
    });
  }, []);

  // Sync to localStorage & SQLite Backend
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('presensi_user', JSON.stringify(currentUser));
      saveDataKey('presensi_user', currentUser);
    } else {
      localStorage.removeItem('presensi_user');
      saveDataKey('presensi_user', null);
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('presensi_school_config', JSON.stringify(schoolConfig));
    saveDataKey('presensi_school_config', schoolConfig);
  }, [schoolConfig]);

  useEffect(() => {
    localStorage.setItem('presensi_classes_detail', JSON.stringify(classesDetail));
    saveDataKey('presensi_classes_detail', classesDetail);
  }, [classesDetail]);

  useEffect(() => {
    localStorage.setItem('presensi_teachers', JSON.stringify(teachers));
    saveDataKey('presensi_teachers', teachers);
  }, [teachers]);

  useEffect(() => {
    localStorage.setItem('presensi_petugas_list', JSON.stringify(petugasList));
    saveDataKey('presensi_petugas_list', petugasList);
  }, [petugasList]);

  useEffect(() => {
    localStorage.setItem('presensi_pengajuan_izin', JSON.stringify(pengajuanIzinList));
    saveDataKey('presensi_pengajuan_izin', pengajuanIzinList);
  }, [pengajuanIzinList]);

  useEffect(() => {
    localStorage.setItem('presensi_students', JSON.stringify(students));
    saveDataKey('presensi_students', students);
  }, [students]);

  useEffect(() => {
    localStorage.setItem('presensi_attendance', JSON.stringify(attendance));
    saveDataKey('presensi_attendance', attendance);
  }, [attendance]);

  useEffect(() => {
    localStorage.setItem('presensi_holidays', JSON.stringify(holidays));
    saveDataKey('presensi_holidays', holidays);
  }, [holidays]);

  useEffect(() => {
    localStorage.setItem('presensi_waconfig', JSON.stringify(waConfig));
    saveDataKey('presensi_waconfig', waConfig);
  }, [waConfig]);

  useEffect(() => {
    localStorage.setItem('presensi_walogs', JSON.stringify(waLogs));
    saveDataKey('presensi_walogs', waLogs);
  }, [waLogs]);

  // Toast Helper
  const showToast = (message) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Login & Logout Handlers
  const handleLogin = (user) => {
    setCurrentUser(user);
    setUserRole(user.role);
    setAssignedClass(user.assignedClass);
    setActiveTab('dashboard');
    showToast(`Selamat datang, ${user.name}!`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAssignedClass(null);
    showToast('Anda telah berhasil keluar dari sistem.');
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
  const handleAddPetugas = (newPetugas) => {
    setPetugasList(prev => [...prev, newPetugas]);
    showToast(`Akun petugas @${newPetugas.username} berhasil dibuat!`);
  };

  const handleUpdatePetugas = (updatedPetugas) => {
    setPetugasList(prev => prev.map(p => p.id === updatedPetugas.id ? updatedPetugas : p));
    showToast(`Akun petugas @${updatedPetugas.username} diperbarui!`);
  };

  const handleDeletePetugas = (id) => {
    setPetugasList(prev => prev.filter(p => p.id !== id));
    showToast(`Akun petugas telah dihapus.`);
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
    const today = new Date().toISOString().slice(0, 10);
    const existingAtt = attendance.find(a => a.personId === izin.studentId && a.tanggal === today);

    if (existingAtt) {
      setAttendance(prev => prev.map(a => 
        a.id === existingAtt.id 
          ? { ...a, status: izin.tipe, keterangan: `Pengajuan disetujui: ${catatan}`, metode: 'Persetujuan Wali Kelas' } 
          : a
      ));
    } else {
      const newAtt = {
        id: `ATT-${Date.now().toString().slice(-4)}`,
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
        waTerkirim: true,
      };
      setAttendance(prev => [newAtt, ...prev]);
    }

    // Push WhatsApp notification
    const student = students.find(s => s.id === izin.studentId);
    if (student && student.phoneOrtu) {
      const newWaLog = {
        id: `WAL-${Date.now().toString().slice(-4)}`,
        waktu: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        target: student.phoneOrtu,
        nama: izin.nama,
        kelas: izin.kelas,
        tipe: 'Persetujuan Izin',
        pesan: `Pemberitahuan Wali Kelas: Pengajuan ${izin.tipe} ananda ${izin.nama} (${izin.kelas}) telah DISETUJUI. Catatan: ${catatan}`,
        status: 'Delivered',
      };
      setWaLogs(prev => [newWaLog, ...prev]);
    }

    showToast(`Pengajuan ${izin.tipe} ${izin.nama} telah disetujui.`);
  };

  const handleRejectIzin = (izinId, catatan) => {
    setPengajuanIzinList(prev => prev.map(p => 
      p.id === izinId ? { ...p, status: 'Ditolak', catatanWali: catatan } : p
    ));
    showToast(`Pengajuan izin ditolak.`);
  };

  // Handler: Scan Attendance from Kiosk
  const handleRecordAttendance = (record) => {
    const today = new Date().toISOString().slice(0, 10);
    
    // Check if already recorded today for this person & scanType
    const existing = attendance.find(a => a.tanggal === today && a.personId === record.personId);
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
        showToast(`Presensi Pulang ${record.nama} berhasil dicatat!`);
        return { success: true };
      }
    }

    const newEntry = {
      id: `ATT-${Date.now().toString().slice(-4)}`,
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
      waTerkirim: true,
    };

    setAttendance(prev => [newEntry, ...prev]);

    // Dispatch Simulated WhatsApp notification
    if (waConfig.autoSendMasuk && record.phoneTarget) {
      const template = record.scanType === 'masuk' ? waConfig.templateMasuk : waConfig.templatePulang;
      const formattedMsg = template
        .replace('{nama}', record.nama)
        .replace('{kelas}', record.kelas)
        .replace('{jam}', record.jam)
        .replace('{tanggal}', today);

      const newWaLog = {
        id: `WAL-${Date.now().toString().slice(-4)}`,
        waktu: record.jam,
        target: record.phoneTarget,
        nama: record.nama,
        kelas: record.kelas,
        tipe: record.scanType === 'masuk' ? 'Masuk' : 'Pulang',
        pesan: formattedMsg,
        status: 'Delivered',
      };
      setWaLogs(prev => [newWaLog, ...prev]);
    }

    showToast(`Presensi ${record.nama} berhasil dicatat!`);
    return { success: true };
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
    setAttendance(prev => prev.map(a => a.id === updatedItem.id ? updatedItem : a));
    
    // Add WA log if triggered
    if (updatedItem.waTerkirim) {
      const newWaLog = {
        id: `WAL-${Date.now().toString().slice(-4)}`,
        waktu: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        target: '6281234567890',
        nama: updatedItem.nama,
        kelas: updatedItem.kelas,
        tipe: 'Koreksi Status',
        pesan: `Pemberitahuan: Status kehadiran ananda ${updatedItem.nama} diubah menjadi: ${updatedItem.status} (${updatedItem.keterangan || '-'}).`,
        status: 'Delivered',
      };
      setWaLogs(prev => [newWaLog, ...prev]);
    }

    showToast(`Status kehadiran ${updatedItem.nama} berhasil diubah ke ${updatedItem.status}!`);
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

  // WhatsApp Test Send
  const handleSendTestWa = (testData) => {
    const newLog = {
      id: `WAL-${Date.now().toString().slice(-4)}`,
      waktu: testData.jam,
      target: testData.target,
      nama: testData.nama,
      kelas: testData.kelas,
      tipe: 'Uji Coba',
      pesan: `[TEST] Notifikasi kehadiran untuk ${testData.nama} (${testData.kelas}) terkirim sukses.`,
      status: 'Delivered',
    };
    setWaLogs(prev => [newLog, ...prev]);
  };

  // Backup Data Generator
  const handleExportBackup = () => {
    return {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      presensi_school_config: schoolConfig,
      presensi_classes_detail: classesDetail,
      presensi_teachers: teachers,
      presensi_petugas_list: petugasList,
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
    if (data.presensi_petugas_list) setPetugasList(data.presensi_petugas_list);
    if (data.presensi_students) setStudents(data.presensi_students);
    if (data.presensi_attendance) setAttendance(data.presensi_attendance);
    if (data.presensi_pengajuan_izin) setPengajuanIzinList(data.presensi_pengajuan_izin);
    if (data.presensi_holidays) setHolidays(data.presensi_holidays);
    if (data.presensi_waconfig) setWaConfig(data.presensi_waconfig);
    if (data.presensi_walogs) setWaLogs(data.presensi_walogs);
    showToast('Seluruh data berhasil dipulihkan dari cadangan!');
    return true;
  };

  // Reset to Factory Default
  const handleResetFactory = () => {
    setSchoolConfig(INITIAL_SCHOOL_CONFIG);
    setClassesDetail(INITIAL_CLASSES_DETAIL);
    setTeachers(INITIAL_TEACHERS);
    setPetugasList(INITIAL_PETUGAS);
    setStudents(INITIAL_STUDENTS);
    setAttendance(INITIAL_ATTENDANCE);
    setPengajuanIzinList(INITIAL_PENGAJUAN_IZIN);
    setHolidays(INITIAL_HOLIDAYS);
    setWaConfig(INITIAL_WA_CONFIG);
    setWaLogs(INITIAL_WA_LOGS);
    showToast('Sistem dikembalikan ke pengaturan default!');
  };

  // If user is not logged in, render Login Page
  if (!currentUser) {
    return (
      <>
        <LoginPage 
          onLogin={handleLogin} 
          petugasList={petugasList}
          teachers={teachers}
          classesDetail={classesDetail}
          schoolConfig={schoolConfig}
          students={students}
          attendance={attendance}
          onAjukanIzin={(newIzin) => {
            setPengajuanIzinList(prev => [newIzin, ...prev]);
            showToast('Pengajuan izin berhasil dikirimkan!');
          }}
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
        </main>
      </div>

      {/* MODALS */}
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
