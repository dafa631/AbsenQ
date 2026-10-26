import React, { useState } from 'react';
import { 
  CalendarCheck, 
  Search, 
  Filter, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  MessageSquare, 
  Edit3, 
  Download,
  AlertCircle,
  GraduationCap,
  Users
} from 'lucide-react';

export default function RiwayatPresensi({ 
  attendance, 
  classes, 
  onOpenEditStatus, 
  userRole,
  assignedClass 
}) {
  const isSuperadmin = userRole === 'superadmin';
  const isWaliKelas = userRole === 'walikelas';

  // Sub-tab: 'siswa' | 'guru' (guru only accessible by superadmin)
  const [activeTipe, setActiveTipe] = useState('siswa');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterClass, setFilterClass] = useState(isWaliKelas && assignedClass ? assignedClass : 'all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDate, setFilterDate] = useState('2026-10-26');

  const effectiveClass = isWaliKelas && assignedClass ? assignedClass : filterClass;

  // Filter attendance based on activeTipe (siswa vs guru)
  const filteredAttendance = attendance.filter(item => {
    // Separate between siswa and guru
    const matchesTipe = activeTipe === 'guru' 
      ? item.tipePerson === 'guru' 
      : item.tipePerson === 'siswa';

    if (!matchesTipe) return false;

    const matchesSearch = item.nama.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesClass = activeTipe === 'guru' 
      ? true 
      : (effectiveClass === 'all' || item.kelas === effectiveClass);
    const matchesStatus = filterStatus === 'all' || item.status === filterStatus;
    const matchesDate = !filterDate || item.tanggal === filterDate;

    return matchesSearch && matchesClass && matchesStatus && matchesDate;
  });

  const countSiswa = attendance.filter(a => a.tipePerson === 'siswa' && (!filterDate || a.tanggal === filterDate)).length;
  const countGuru = attendance.filter(a => a.tipePerson === 'guru' && (!filterDate || a.tanggal === filterDate)).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Riwayat Log Presensi</h2>
            <span className="px-2 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-700 rounded-md">
              {filteredAttendance.length} Catatan ({activeTipe === 'siswa' ? 'Siswa' : 'Guru'})
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Log pencatatan kehadiran terpisah antara siswa dan tenaga pendidik/guru.
          </p>
        </div>

        {/* Tab Pemisah: Siswa vs Guru */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setActiveTipe('siswa')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTipe === 'siswa' 
                ? 'bg-white text-slate-900 shadow-2xs' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
            <span>Presensi Siswa</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 font-bold">
              {countSiswa}
            </span>
          </button>

          {isSuperadmin && (
            <button
              onClick={() => setActiveTipe('guru')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTipe === 'guru' 
                  ? 'bg-white text-slate-900 shadow-2xs' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-emerald-600" />
              <span>Presensi Guru</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 font-bold">
                {countGuru}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={activeTipe === 'siswa' ? 'Cari nama siswa...' : 'Cari nama guru...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Tanggal */}
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="px-2 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none font-medium"
            />
          </div>

          {/* Rombel Filter (Hanya untuk Tab Siswa) */}
          {activeTipe === 'siswa' && !isWaliKelas && (
            <select
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
              className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none font-medium text-slate-700"
            >
              <option value="all">Semua Kelas</option>
              {classes.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          )}

          {activeTipe === 'siswa' && isWaliKelas && (
            <span className="px-2.5 py-1 text-xs bg-indigo-50 text-indigo-700 font-bold rounded-lg border border-indigo-200">
              {assignedClass}
            </span>
          )}

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none font-semibold text-slate-700"
          >
            <option value="all">Semua Status</option>
            <option value="Hadir">Hadir</option>
            <option value="Sakit">Sakit</option>
            <option value="Izin">Izin</option>
            <option value="Alfa">Alfa</option>
            <option value="Dispensasi">Dispensasi</option>
          </select>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 border-b border-slate-200/80 uppercase font-semibold text-[10px] tracking-wider">
                <th className="py-2.5 px-4">Tanggal & Waktu</th>
                <th className="py-2.5 px-3">{activeTipe === 'siswa' ? 'Nama Siswa' : 'Nama Guru & Pendidik'}</th>
                <th className="py-2.5 px-3">{activeTipe === 'siswa' ? 'Rombel' : 'Mata Pelajaran'}</th>
                <th className="py-2.5 px-3">Metode Scan</th>
                <th className="py-2.5 px-3">Status Kehadiran</th>
                <th className="py-2.5 px-3">Keterangan</th>
                <th className="py-2.5 px-3">{activeTipe === 'siswa' ? 'WhatsApp Ortu' : 'WhatsApp Guru'}</th>
                <th className="py-2.5 px-4 text-right">Ubah Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAttendance.length > 0 ? (
                filteredAttendance.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{row.tanggal}</div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {row.jamMasuk ? `${row.jamMasuk} WIB` : 'Tidak Scan'}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-900">
                      {row.nama}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        activeTipe === 'siswa' 
                          ? 'bg-slate-100 text-slate-700' 
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                      }`}>
                        {row.kelas}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-600 font-medium">
                      {row.metode}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        row.status === 'Hadir' 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                          : row.status === 'Sakit'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : row.status === 'Izin'
                              ? 'bg-sky-50 text-sky-700 border-sky-200'
                              : row.status === 'Dispensasi'
                                ? 'bg-purple-50 text-purple-700 border-purple-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
                        {row.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-500 max-w-[200px] truncate">
                      {row.keterangan || '-'}
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Terkirim</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => onOpenEditStatus(row)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-md text-[11px] font-semibold transition-all shadow-2xs"
                      >
                        <Edit3 className="w-3 h-3 text-indigo-600" />
                        <span>Koreksi</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 text-xs">
                    Tidak ada catatan presensi {activeTipe === 'siswa' ? 'siswa' : 'guru'} pada tanggal dan filter yang dipilih.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
