import React from 'react';
import { 
  LayoutDashboard, 
  QrCode, 
  Users, 
  GraduationCap, 
  CalendarCheck, 
  CalendarOff, 
  MessageSquareShare, 
  FileSpreadsheet, 
  Building2, 
  ShieldCheck,
  School,
  LogOut,
  FileCheck2,
  UserCheck,
  Settings,
  X,
  Database
} from 'lucide-react';

export default function Sidebar({ 
  activeTab, 
  setActiveTab, 
  userRole, 
  currentUser, 
  assignedClass,
  onLogout,
  pendingIzinCount = 0,
  schoolConfig,
  mobileOpen = false,
  onCloseMobile
}) {
  const menuItems = [
    { id: 'dashboard', label: userRole === 'walikelas' ? 'Dashboard Wali Kelas' : 'Dashboard', icon: LayoutDashboard, roles: ['superadmin', 'petugas', 'walikelas'] },
    { id: 'scanner', label: 'Terminal Scanner', icon: QrCode, badge: 'Live', roles: ['superadmin', 'petugas'] },
    { id: 'presensi', label: 'Riwayat Presensi', icon: CalendarCheck, roles: ['superadmin', 'petugas', 'walikelas'] },
    { id: 'pengajuan', label: 'Pengajuan Izin', icon: FileCheck2, badge: pendingIzinCount > 0 ? `${pendingIzinCount} Baru` : null, roles: ['superadmin', 'walikelas'] },
    { id: 'siswa', label: userRole === 'walikelas' ? `Data Siswa (${assignedClass || 'Kelas'})` : 'Data Siswa', icon: GraduationCap, roles: ['superadmin', 'petugas', 'walikelas'] },
    { id: 'generateqr', label: 'Generate & Cetak QR', icon: QrCode, roles: ['superadmin'] },
    { id: 'kelas', label: 'Kelas & Jurusan', icon: Building2, roles: ['superadmin'] },
    { id: 'guru', label: 'Data Guru', icon: Users, roles: ['superadmin'] },
    { id: 'petugas', label: 'Data Petugas', icon: ShieldCheck, roles: ['superadmin'] },
    { id: 'harilibur', label: 'Hari Libur & Kalender', icon: CalendarOff, roles: ['superadmin'] },
    { id: 'whatsapp', label: 'WhatsApp Gateway', icon: MessageSquareShare, badge: 'Active', roles: ['superadmin'] },
    { id: 'laporan', label: userRole === 'walikelas' ? `Laporan PDF ${assignedClass || ''}` : 'Rekap & Cetak Laporan', icon: FileSpreadsheet, roles: ['superadmin', 'petugas', 'walikelas'] },
    { id: 'backup', label: 'Backup & Restore', icon: Database, roles: ['superadmin'] },
    { id: 'pengaturan', label: 'Pengaturan Sekolah', icon: Settings, roles: ['superadmin'] },
  ];

  const filteredItems = menuItems.filter(item => item.roles.includes(userRole));
  const namaSekolah = schoolConfig?.namaSekolah || 'SMAN 1 Teladan';
  const logoSekolah = schoolConfig?.logoUrl;

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div 
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 md:hidden animate-in fade-in duration-200"
          aria-hidden="true"
        />
      )}

      {/* Responsive Sidebar Drawer */}
      <aside 
        className={`w-64 bg-white border-r border-slate-200/80 flex flex-col h-screen select-none fixed md:sticky top-0 z-50 md:z-30 transition-transform duration-200 ease-in-out no-print ${
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white flex items-center justify-center shadow-sm shadow-indigo-200 overflow-hidden shrink-0">
              {logoSekolah ? (
                <img src={logoSekolah} alt="Logo" className="w-full h-full object-contain p-1" />
              ) : (
                <School className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-slate-900 tracking-tight text-base">PresensiQ</span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium truncate" title={namaSekolah}>
                {namaSekolah}
              </p>
            </div>
          </div>

          {/* Close button for mobile */}
          <button 
            onClick={onCloseMobile}
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Tutup Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div className="px-3 pb-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            {userRole === 'walikelas' ? `Menu Wali Kelas (${assignedClass || 'XII'})` : 'Menu Utama'}
          </div>
          {filteredItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (onCloseMobile) onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive 
                    ? 'bg-slate-900 text-white shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                  <span className="truncate">{item.label}</span>
                </div>
                {item.badge && (
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                    isActive 
                      ? 'bg-white/20 text-white' 
                      : item.badge === 'Live' 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80 animate-pulse'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

      {/* User Profile & Logout Section */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/50 space-y-2">
        <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs border border-indigo-200 shrink-0">
            {userRole === 'superadmin' ? 'SA' : userRole === 'walikelas' ? 'WK' : 'PT'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-slate-800 truncate">
              {currentUser ? currentUser.name : 'Administrator'}
            </p>
            <p className="text-[10px] text-slate-400 truncate">
              {userRole === 'superadmin' 
                ? 'Superadmin' 
                : userRole === 'walikelas' 
                  ? `Wali Kelas • ${assignedClass || 'XII'}` 
                  : 'Petugas Piket'}
            </p>
          </div>
        </div>

        {/* Logout Button */}
        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Keluar (Logout)</span>
        </button>
      </div>
    </aside>
    </>
  );
}
