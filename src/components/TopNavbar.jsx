import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  Search, 
  QrCode, 
  Radio, 
  ChevronDown, 
  ShieldCheck, 
  UserCircle2, 
  CheckCircle2, 
  Sparkles,
  ExternalLink,
  LogOut,
  Menu
} from 'lucide-react';

export default function TopNavbar({ 
  userRole, 
  setUserRole, 
  onOpenScanner, 
  waStatus, 
  onGlobalSearch,
  currentUser,
  onLogout,
  onToggleMobileSidebar
}) {
  const [time, setTime] = useState(new Date());
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = time.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const formattedDate = time.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  return (
    <header className="h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20 no-print gap-2">
      {/* Left Area: Mobile Hamburger Toggle + Search */}
      <div className="flex items-center gap-2 sm:gap-3 flex-1 max-w-md">
        <button
          onClick={onToggleMobileSidebar}
          className="md:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
          title="Buka Navigasi"
          aria-label="Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="relative w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari... (Tekan /)"
            onChange={(e) => onGlobalSearch && onGlobalSearch(e.target.value)}
            className="w-full pl-9 pr-8 sm:pr-12 py-1.5 text-xs bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 placeholder:text-slate-400 font-medium"
          />
          <span className="hidden sm:inline absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono bg-white border border-slate-200 text-slate-400 px-1.5 py-0.5 rounded shadow-2xs">
            /
          </span>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Live Clock Pill */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-600">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="font-semibold text-slate-800">{formattedTime} WIB</span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-500 text-[11px]">{formattedDate}</span>
        </div>

        {/* WhatsApp Gateway Status */}
        <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50/80 text-emerald-700 border border-emerald-200/80 rounded-lg text-xs font-medium">
          <Radio className="w-3.5 h-3.5 animate-pulse text-emerald-600" />
          <span>Fonnte WA Gateway: <strong>Aktif</strong></span>
        </div>

        {/* Quick Launch Terminal Scanner */}
        <button
          onClick={onOpenScanner}
          className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-lg text-xs font-semibold shadow-xs shadow-indigo-200 transition-all"
        >
          <QrCode className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Buka Scanner</span>
        </button>

        {/* User Account / Role Switcher Menu */}
        <div className="relative">
          <button
            onClick={() => setRoleMenuOpen(!roleMenuOpen)}
            className="flex items-center gap-2 px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 transition-all"
          >
            <div className="w-5 h-5 rounded-md bg-slate-900 text-white flex items-center justify-center text-[10px] font-bold">
              {userRole === 'superadmin' ? 'SA' : userRole === 'petugas' ? 'PT' : 'WK'}
            </div>
            <span className="font-semibold text-slate-800">
              {userRole === 'superadmin' ? 'Superadmin' : userRole === 'petugas' ? 'Petugas Piket' : 'Wali Kelas'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {roleMenuOpen && (
            <div 
              className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-xl shadow-lg p-1.5 z-50 text-xs"
              onClick={() => setRoleMenuOpen(false)}
            >
              <div className="px-2.5 py-2 border-b border-slate-100 mb-1">
                <p className="font-bold text-slate-900 truncate">
                  {currentUser ? currentUser.name : 'Administrator'}
                </p>
                <p className="text-[10px] text-slate-400 truncate">
                  {currentUser ? currentUser.email : 'admin@sman1teladan.sch.id'}
                </p>
                <div className="mt-1 inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                  {userRole === 'superadmin' ? 'Super Administrator' : userRole === 'petugas' ? 'Petugas Piket Gerbang' : 'Wali Kelas Binaan'}
                </div>
              </div>

              {/* FITUR GANTI ROLE HANYA MUNCUL PADA SUPERADMIN */}
              {userRole === 'superadmin' && (
                <>
                  <div className="px-2 py-1 font-semibold text-slate-400 text-[10px] uppercase tracking-wider">
                    Simulasi Ganti Role Akses
                  </div>
                  <button
                    onClick={() => setUserRole('superadmin')}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between ${
                      userRole === 'superadmin' ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span>Superadmin</span>
                    {userRole === 'superadmin' && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />}
                  </button>
                  <button
                    onClick={() => setUserRole('petugas')}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between ${
                      userRole === 'petugas' ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span>Petugas Piket</span>
                    {userRole === 'petugas' && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />}
                  </button>
                  <button
                    onClick={() => setUserRole('walikelas')}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between ${
                      userRole === 'walikelas' ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span>Wali Kelas (XII MIPA 1)</span>
                    {userRole === 'walikelas' && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />}
                  </button>

                  <div className="my-1 border-t border-slate-100"></div>
                </>
              )}

              <button
                onClick={onLogout}
                className="w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-2 text-rose-600 hover:bg-rose-50 font-medium"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar (Logout)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
