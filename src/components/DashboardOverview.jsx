import React from 'react';
import { todayLocal } from '../utils/date';
import { isSystemAlfa } from '../utils/attendanceMerge';
import { 
  Users, 
  UserCheck, 
  UserX, 
  Clock, 
  QrCode, 
  ArrowUpRight, 
  CheckCircle2, 
  AlertTriangle,
  FileSpreadsheet,
  GraduationCap,
  MessageSquare,
  Sparkles,
  FileCheck2,
  PhoneCall
} from 'lucide-react';

export default function DashboardOverview({ 
  students, 
  attendance, 
  onNavigate, 
  userRole,
  assignedClass,
  onOpenEditStatus,
  pengajuanIzinList,
  schoolConfig 
}) {
  const isWaliKelas = userRole === 'walikelas';

  // Filter students if Wali Kelas
  const relevantStudents = isWaliKelas && assignedClass
    ? students.filter(s => s.kelas === assignedClass)
    : students;

  const totalStudents = relevantStudents.length;
  
  // Calculate attendance metrics
  const relevantAttendance = attendance.filter(a => {
    if (a.tipePerson !== 'siswa') return false;
    return isWaliKelas && assignedClass ? a.kelas === assignedClass : true;
  });

  // Ringkasan hanya untuk hari ini
  const today = todayLocal();
  const todayAttendance = relevantAttendance.filter(a => a.tanggal === today);

  const hadirCount = todayAttendance.filter(a => a.status === 'Hadir').length;
  const sakitCount = todayAttendance.filter(a => a.status === 'Sakit').length;
  const izinCount = todayAttendance.filter(a => a.status === 'Izin').length;
  const alfaCount = todayAttendance.filter(a => a.status === 'Alfa').length;

  // Aktivitas terbaru: presensi nyata (alfa otomatis tidak ditampilkan agar tidak memenuhi daftar)
  const recentActivity = relevantAttendance.filter(a => !isSystemAlfa(a));
  const belumAbsen = Math.max(0, totalStudents - hadirCount - sakitCount - izinCount - alfaCount);

  const hadirPercentage = totalStudents > 0 ? Math.round((hadirCount / totalStudents) * 100) : 0;

  // Siswa dengan Alfa 3+ hari berturut-turut, dihitung dari catatan presensi terbaru per siswa
  const logsByStudent = new Map();
  for (const a of attendance) {
    if (a.tipePerson !== 'siswa') continue;
    if (!logsByStudent.has(a.personId)) logsByStudent.set(a.personId, []);
    logsByStudent.get(a.personId).push(a);
  }
  const countConsecutiveAlfa = (studentId) => {
    const logs = (logsByStudent.get(studentId) || [])
      .slice()
      .sort((x, y) => String(y.tanggal).localeCompare(String(x.tanggal)));
    let count = 0;
    for (const log of logs) {
      if (log.status !== 'Alfa') break;
      count += 1;
    }
    return count;
  };
  const warningStudents = relevantStudents
    .map(s => ({ ...s, consecutiveAlfa: countConsecutiveAlfa(s.id) }))
    .filter(s => s.consecutiveAlfa >= 3);

  // Pending leave requests for this class
  const pendingRequests = pengajuanIzinList ? pengajuanIzinList.filter(p => {
    const matchesClass = isWaliKelas && assignedClass ? p.kelas === assignedClass : true;
    return matchesClass && p.status === 'Menunggu Review';
  }) : [];

  return (
    <div className="space-y-6">
      {/* Top Banner / Welcome */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
              {isWaliKelas ? `Dashboard Wali Kelas • ${assignedClass || 'XII MIPA 1'}` : `${schoolConfig?.namaSekolah || 'SMAN 1 Teladan'} • Pusat Administrator`}
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500 font-medium">Tahun Ajaran {schoolConfig?.tahunAjaran || '2026/2027'} ({schoolConfig?.semester || 'Ganjil'})</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-1">
            {isWaliKelas ? `Monitoring Kehadiran Siswa ${assignedClass}` : 'Ringkasan Kehadiran Sekolah Terpadu'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {isWaliKelas 
              ? `Memantau secara real-time status kehadiran ${totalStudents} siswa di kelas binaan Anda.` 
              : 'Monitoring tingkat kehadiran siswa secara otomatis via pemindaian QR Code dan tap RFID.'}
          </p>
        </div>

        {/* Quick Action Pill Buttons */}
        <div className="flex items-center gap-2">
          {isWaliKelas ? (
            <>
              <button
                onClick={() => onNavigate('pengajuan')}
                className="flex items-center gap-2 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-all active:scale-95"
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Review Izin ({pendingRequests.length})</span>
              </button>
              <button
                onClick={() => onNavigate('laporan')}
                className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold shadow-2xs transition-all"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
                <span>Laporan Kelas</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => onNavigate('scanner')}
                className="flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-all active:scale-95"
              >
                <QrCode className="w-3.5 h-3.5 text-indigo-400" />
                <span>Buka Scanner</span>
              </button>
              <button
                onClick={() => onNavigate('laporan')}
                className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold shadow-2xs transition-all"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
                <span>Rekap Laporan</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* PERINGATAN KETIDAKHADIRAN 3+ HARI (ALERTI KHUSUS WALI KELAS & SUPERADMIN) */}
      {warningStudents.length > 0 && (
        <div className="bg-amber-50/80 border-2 border-amber-300/80 rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-amber-950 uppercase tracking-wide">
                  Peringatan Ketidakhadiran (3+ Hari Berturut-turut Tanpa Keterangan)
                </h3>
                <p className="text-[11px] text-amber-800">
                  Ditemukan siswa yang tidak hadir 3 hari berturut-turut tanpa konfirmasi (Alfa). Segera lakukan pemanggilan atau kunjungan rumah (home visit).
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 bg-amber-200/60 text-amber-900 rounded-lg text-xs font-bold">
              {warningStudents.length} Siswa Perlu Penanganan
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {warningStudents.map((ws) => (
              <div key={ws.id} className="bg-white p-3 rounded-xl border border-amber-200 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img src={ws.foto} alt={ws.nama} className="w-9 h-9 rounded-lg object-cover border border-amber-200" />
                  <div>
                    <div className="font-bold text-slate-900 text-xs">{ws.nama}</div>
                    <div className="text-[10px] text-rose-600 font-bold">Alfa: {ws.consecutiveAlfa} Hari Berturut-turut • {ws.kelas}</div>
                  </div>
                </div>
                <a
                  href={`https://wa.me/${ws.phoneOrtu}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-[11px] font-semibold transition-all"
                >
                  <PhoneCall className="w-3 h-3" />
                  <span>Hubungi Ortu</span>
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Metric Cards Grid - Clean Attio / Cal.com Style */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Siswa */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              {isWaliKelas ? `Siswa ${assignedClass}` : 'Total Siswa'}
            </span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{totalStudents}</div>
          <p className="text-[10px] text-slate-400 mt-1">Terdaftar aktif</p>
        </div>

        {/* Hadir (%) */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Tingkat Hadir</span>
            <UserCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600">{hadirPercentage}%</div>
          <p className="text-[10px] text-slate-500 mt-1">{hadirCount} siswa hadir</p>
        </div>

        {/* Sakit */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Sakit</span>
            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
          </div>
          <div className="text-2xl font-bold text-amber-600">{sakitCount}</div>
          <p className="text-[10px] text-slate-400 mt-1">Surat terlampir</p>
        </div>

        {/* Izin */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Izin</span>
            <span className="w-2 h-2 rounded-full bg-sky-400"></span>
          </div>
          <div className="text-2xl font-bold text-sky-600">{izinCount}</div>
          <p className="text-[10px] text-slate-400 mt-1">Disetujui wali</p>
        </div>

        {/* Alfa */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Alfa</span>
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
          </div>
          <div className="text-2xl font-bold text-rose-600">{alfaCount}</div>
          <p className="text-[10px] text-slate-400 mt-1">Tanpa konfirmasi</p>
        </div>

        {/* Belum Absen */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Belum Absen</span>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-700">{belumAbsen}</div>
          <p className="text-[10px] text-slate-400 mt-1">Pintu gerbang</p>
        </div>
      </div>

      {/* Attendance Distribution Visual Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
          <span>Distribusi Kehadiran Hari Ini {isWaliKelas && `(${assignedClass})`}</span>
          <span className="text-slate-500">{hadirCount} dari {totalStudents} Siswa Terverifikasi</span>
        </div>
        <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex">
          <div style={{ width: `${(hadirCount / (totalStudents || 1)) * 100}%` }} className="bg-emerald-500 h-full transition-all duration-500"></div>
          <div style={{ width: `${(sakitCount / (totalStudents || 1)) * 100}%` }} className="bg-amber-400 h-full transition-all duration-500"></div>
          <div style={{ width: `${(izinCount / (totalStudents || 1)) * 100}%` }} className="bg-sky-400 h-full transition-all duration-500"></div>
          <div style={{ width: `${(alfaCount / (totalStudents || 1)) * 100}%` }} className="bg-rose-500 h-full transition-all duration-500"></div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Hadir ({hadirCount})</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span> Sakit ({sakitCount})</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-sky-400"></span> Izin ({izinCount})</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Alfa ({alfaCount})</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-slate-200"></span> Belum Scan ({belumAbsen})</span>
        </div>
      </div>

      {/* Live Table: Log Kehadiran Terkini */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Aktivitas Presensi Terkini {isWaliKelas && `(Siswa ${assignedClass})`}
            </h3>
            <p className="text-xs text-slate-500">Menampilkan rekaman absensi siswa yang tercatat hari ini.</p>
          </div>
          <button
            onClick={() => onNavigate('presensi')}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
          >
            <span>Lihat Semua Log</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 border-b border-slate-200/80 uppercase font-semibold text-[10px] tracking-wider">
                <th className="py-2.5 px-4">Nama Siswa</th>
                <th className="py-2.5 px-3">Kelas</th>
                <th className="py-2.5 px-3">Jam Masuk</th>
                <th className="py-2.5 px-3">Metode</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">WhatsApp Ortu</th>
                <th className="py-2.5 px-4 text-right">Koreksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentActivity.slice(0, 6).map((att) => {
                const isLate = att.keterangan && att.keterangan.includes('Terlambat');
                return (
                  <tr key={att.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {att.nama}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                        {att.kelas}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600">
                      {att.jamMasuk ? `${att.jamMasuk} WIB` : '-'}
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {att.metode}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        att.status === 'Hadir' 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                          : att.status === 'Sakit'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : att.status === 'Izin'
                              ? 'bg-sky-50 text-sky-700 border-sky-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
                        {att.status}
                        {isLate && ' (Terlambat)'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Terkirim</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => onOpenEditStatus(att)}
                        className="text-xs text-indigo-600 hover:text-indigo-800 font-medium hover:underline"
                      >
                        Ubah
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
