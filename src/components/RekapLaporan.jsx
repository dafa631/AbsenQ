import React, { useState } from 'react';
import { 
  FileText, 
  Download, 
  Calendar, 
  School, 
  X, 
  Printer, 
  ArrowLeft,
  CheckCircle2
} from 'lucide-react';

export default function RekapLaporan({ 
  students = [], 
  teachers = [], 
  attendance = [], 
  classes = [], 
  userRole, 
  assignedClass, 
  schoolConfig 
}) {
  const isSuperadmin = userRole === 'superadmin';
  const isWaliKelas = userRole === 'walikelas';

  // Form States
  const [studentMonth, setStudentMonth] = useState('2026-10');
  const [selectedClass, setSelectedClass] = useState(isWaliKelas && assignedClass ? assignedClass : '');
  const [teacherMonth, setTeacherMonth] = useState('2026-10');

  // Preview State (if user is viewing generated report)
  const [previewMode, setPreviewMode] = useState(null); // 'siswa' | 'guru' | null

  // Format month to readable Indonesian text (e.g. "Oktober 2026")
  const formatMonthName = (monthStr) => {
    if (!monthStr) return 'Oktober 2026';
    const [year, month] = monthStr.split('-');
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    return `${months[parseInt(month, 10) - 1]} ${year}`;
  };

  // Student report calculations
  const effectiveStudentClass = isWaliKelas && assignedClass ? assignedClass : selectedClass;
  const filteredStudents = students.filter(s => 
    !effectiveStudentClass || s.kelas === effectiveStudentClass
  );

  const studentStats = filteredStudents.map(student => {
    const studentLogs = attendance.filter(a => a.personId === student.id);
    const hadir = studentLogs.filter(a => a.status === 'Hadir').length;
    const sakit = studentLogs.filter(a => a.status === 'Sakit').length;
    const izin = studentLogs.filter(a => a.status === 'Izin').length;
    const alfa = studentLogs.filter(a => a.status === 'Alfa').length;
    const totalRecorded = hadir + sakit + izin + alfa;
    const persentase = Math.min(100, Math.round((hadir / (totalRecorded || 1)) * 100));

    return {
      ...student,
      hadir,
      sakit,
      izin,
      alfa,
      persentase: totalRecorded > 0 ? persentase : 100,
    };
  });

  // Teacher report calculations
  const teacherStats = teachers.map(teacher => {
    const teacherLogs = attendance.filter(a => a.personId === teacher.id);
    const hadir = teacherLogs.filter(a => a.status === 'Hadir').length;
    const sakit = teacherLogs.filter(a => a.status === 'Sakit').length;
    const izin = teacherLogs.filter(a => a.status === 'Izin').length;
    const alfa = teacherLogs.filter(a => a.status === 'Alfa').length;
    const totalRecorded = hadir + sakit + izin + alfa;
    const persentase = Math.min(100, Math.round((hadir / (totalRecorded || 1)) * 100));

    return {
      ...teacher,
      hadir,
      sakit,
      izin,
      alfa,
      persentase: totalRecorded > 0 ? persentase : 100,
    };
  });

  // Action: Generate PDF (Opens print view)
  const handleGeneratePdf = (tipe) => {
    if (tipe === 'siswa' && !effectiveStudentClass && !isWaliKelas) {
      alert("Silakan pilih kelas terlebih dahulu sebelum membuat laporan.");
      return;
    }
    setPreviewMode(tipe);
    setTimeout(() => {
      window.print();
    }, 400);
  };

  // Action: Generate DOC (Microsoft Word Export)
  const handleGenerateDoc = (tipe) => {
    if (tipe === 'siswa' && !effectiveStudentClass && !isWaliKelas) {
      alert("Silakan pilih kelas terlebih dahulu sebelum membuat laporan.");
      return;
    }

    const isSiswa = tipe === 'siswa';
    const monthName = formatMonthName(isSiswa ? studentMonth : teacherMonth);
    const title = isSiswa 
      ? `Laporan_Absensi_Siswa_${effectiveStudentClass || 'Semua'}_${monthName}`
      : `Laporan_Absensi_Guru_${monthName}`;

    let rowsHtml = '';
    if (isSiswa) {
      studentStats.forEach((st, idx) => {
        rowsHtml += `<tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td>${st.nisn}</td>
          <td>${st.nama}</td>
          <td style="text-align:center;">${st.kelas}</td>
          <td style="text-align:center;">${st.hadir}</td>
          <td style="text-align:center;">${st.sakit}</td>
          <td style="text-align:center;">${st.izin}</td>
          <td style="text-align:center;">${st.alfa}</td>
          <td style="text-align:right;">${st.persentase}%</td>
        </tr>`;
      });
    } else {
      teacherStats.forEach((tc, idx) => {
        rowsHtml += `<tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td>${tc.nip}</td>
          <td>${tc.nama}</td>
          <td style="text-align:center;">${tc.mapel}</td>
          <td style="text-align:center;">${tc.hadir}</td>
          <td style="text-align:center;">${tc.sakit}</td>
          <td style="text-align:center;">${tc.izin}</td>
          <td style="text-align:center;">${tc.alfa}</td>
          <td style="text-align:right;">${tc.persentase}%</td>
        </tr>`;
      });
    }

    const docContent = `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <div style="text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px;">
          <h2 style="margin: 0; font-size: 16pt;">${(schoolConfig?.namaSekolah || 'SMAN 1 TELADAN').toUpperCase()}</h2>
          <p style="margin: 4px 0; font-size: 10pt;">${schoolConfig?.alamatSekolah || 'Jl. Pendidikan No. 45, Kota Teladan'} | Telp: ${schoolConfig?.telepon || '(021) 7890123'}</p>
          <h3 style="margin: 10px 0 0 0; font-size: 12pt;">${isSiswa ? `LAPORAN KEHADIRAN SISWA KELAS ${effectiveStudentClass || ''}` : 'LAPORAN KEHADIRAN TENAGA PENDIDIK & GURU'}</h3>
          <p style="margin: 2px 0; font-size: 10pt;">Periode: ${monthName} | Tahun Ajaran: ${schoolConfig?.tahunAjaran || '2026/2027'}</p>
        </div>

        <table border="1" cellpadding="6" cellspacing="0" style="border-collapse: collapse; width: 100%; font-size: 10pt;">
          <thead>
            <tr style="background-color: #f2f2f2;">
              <th width="40">No</th>
              <th>${isSiswa ? 'NISN' : 'NIP'}</th>
              <th>Nama Lengkap</th>
              <th>${isSiswa ? 'Kelas' : 'Mata Pelajaran'}</th>
              <th>Hadir</th>
              <th>Sakit</th>
              <th>Izin</th>
              <th>Alfa</th>
              <th>Persentase</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <div style="margin-top: 40px; width: 100%;">
          <table style="width: 100%; border: none;">
            <tr>
              <td style="width: 50%; text-align: center; border: none;">
                <p>Mengetahui,</p>
                <p><strong>Kepala ${schoolConfig?.namaSekolah || 'Sekolah'}</strong></p>
                <br/><br/><br/>
                <p><u><strong>${schoolConfig?.kepalaSekolah || 'Dr. H. Bambang Sutrisno, M.Pd.'}</strong></u></p>
                <p>NIP. ${schoolConfig?.nipKepalaSekolah || '19680715 199303 1 005'}</p>
              </td>
              <td style="width: 50%; text-align: center; border: none;">
                <p>Kota Teladan, ${new Date().toLocaleDateString('id-ID')}</p>
                <p><strong>${isSiswa ? 'Wali Kelas' : 'Petugas Presensi'}</strong></p>
                <br/><br/><br/>
                <p><u><strong>${isSiswa ? 'Drs. H. Mulyadi, M.Pd.' : 'Rian Pratama, S.Pd.'}</strong></u></p>
                <p>NIP. 19780512 200501 1 002</p>
              </td>
            </tr>
          </table>
        </div>
      </div>
    `;

    // Download as .doc
    const sourceHTML = `<!DOCTYPE html><html><head><meta charset='utf-8'><title>${title}</title></head><body>${docContent}</body></html>`;
    const source = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(sourceHTML);
    const fileDownload = document.createElement("a");
    document.body.appendChild(fileDownload);
    fileDownload.href = source;
    fileDownload.download = `${title}.doc`;
    fileDownload.click();
    document.body.removeChild(fileDownload);
  };

  return (
    <div className="space-y-6">
      {/* MAIN CONTAINER MATCHING SCREENSHOT */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-8 shadow-xs no-print">
        {/* Title & Subtitle from Screenshot */}
        <div className="mb-7">
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Generate Laporan
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Laporan absensi siswa dan guru
          </p>
        </div>

        {/* Two Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* CARD 1: Laporan Absen Siswa */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-slate-900">
                Laporan Absen Siswa
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Bulan Input */}
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                    Bulan
                  </label>
                  <div className="relative">
                    <input
                      type="month"
                      value={studentMonth}
                      onChange={(e) => setStudentMonth(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 font-medium cursor-pointer"
                    />
                  </div>
                </div>

                {/* Kelas Select */}
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                    Kelas
                  </label>
                  {isWaliKelas ? (
                    <div className="px-3 py-2 text-xs bg-indigo-50 border border-indigo-200 rounded-xl font-bold text-indigo-700">
                      {assignedClass} (Kelas Anda)
                    </div>
                  ) : (
                    <select
                      value={selectedClass}
                      onChange={(e) => setSelectedClass(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-indigo-400/80 rounded-xl outline-none ring-2 ring-indigo-500/20 focus:border-indigo-600 text-slate-800 font-medium cursor-pointer"
                    >
                      <option value="">--Pilih kelas--</option>
                      {classes.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            </div>

            {/* Stacked Action Buttons */}
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => handleGeneratePdf('siswa')}
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white rounded-xl font-semibold text-xs shadow-xs transition-all flex items-center justify-center gap-2"
              >
                <FileText className="w-4 h-4 text-rose-400" />
                <span>Generate PDF (Cetak / Simpan)</span>
              </button>

              <button
                type="button"
                onClick={() => handleGenerateDoc('siswa')}
                className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 active:scale-[0.99] rounded-xl font-semibold text-xs shadow-2xs transition-all flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4 text-indigo-600" />
                <span>Generate DOC (Microsoft Word)</span>
              </button>
            </div>
          </div>

          {/* CARD 2: Laporan Absen Guru (Visible if Superadmin) */}
          {isSuperadmin ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Laporan Absen Guru
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Total guru: <strong className="text-slate-700">{teachers.length}</strong>
                  </p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                    Bulan
                  </label>
                  <div className="relative">
                    <input
                      type="month"
                      value={teacherMonth}
                      onChange={(e) => setTeacherMonth(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 font-medium cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Stacked Action Buttons */}
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => handleGeneratePdf('guru')}
                  className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white rounded-xl font-semibold text-xs shadow-xs transition-all flex items-center justify-center gap-2"
                >
                  <FileText className="w-4 h-4 text-rose-400" />
                  <span>Generate PDF (Cetak / Simpan)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleGenerateDoc('guru')}
                  className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 active:scale-[0.99] rounded-xl font-semibold text-xs shadow-2xs transition-all flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4 text-indigo-600" />
                  <span>Generate DOC (Microsoft Word)</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 flex flex-col items-center justify-center text-center text-slate-400">
              <School className="w-8 h-8 mb-2 opacity-50" />
              <p className="text-xs font-semibold">Laporan Guru Khusus Superadmin</p>
              <p className="text-[11px] mt-1 max-w-xs">Wali kelas dan petugas piket hanya memiliki hak akses untuk laporan kehadiran siswa.</p>
            </div>
          )}
        </div>
      </div>

      {/* REPORT PREVIEW / PRINT SHEET CONTAINER */}
      {previewMode && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-slate-900 text-white p-3.5 rounded-xl no-print text-xs shadow-md">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="font-semibold">
                Preview Dokumen {previewMode === 'siswa' ? `Absensi Siswa (${effectiveStudentClass || 'Semua'})` : 'Absensi Guru'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold shadow-xs"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak / Print Ulang</span>
              </button>
              <button
                onClick={() => setPreviewMode(null)}
                className="flex items-center gap-1 px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded-lg font-semibold"
              >
                <X className="w-3.5 h-3.5" />
                <span>Tutup Preview</span>
              </button>
            </div>
          </div>

          {/* PRINTABLE REPORT DOCUMENT */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-8 max-w-5xl mx-auto card-print">
            {/* Kop Surat Resmi */}
            <div className="border-b-2 border-slate-900 pb-4 mb-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-xl overflow-hidden p-1 shrink-0">
                  {schoolConfig?.logoUrl ? (
                    <img src={schoolConfig.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                  ) : (
                    <School className="w-8 h-8" />
                  )}
                </div>
                <div>
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                    PEMERINTAH PROVINSI • DINAS PENDIDIKAN
                  </div>
                  <h1 className="text-lg font-extrabold text-slate-900 tracking-tight uppercase">
                    {schoolConfig?.namaSekolah || 'SMA NEGERI 1 TELADAN'}
                  </h1>
                  <p className="text-[11px] text-slate-500">
                    {schoolConfig?.alamatSekolah || 'Jl. Pendidikan No. 45, Kota Teladan'} • Telp: {schoolConfig?.telepon || '(021) 7890123'} • Web: {schoolConfig?.website || 'sman1teladan.sch.id'}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="px-2.5 py-1 bg-slate-100 text-slate-800 rounded font-mono font-bold text-xs uppercase">
                  LAPORAN PRESENSI {previewMode === 'siswa' ? 'SISWA' : 'GURU'}
                </span>
                <div className="text-[11px] font-semibold text-slate-600 mt-1">
                  Periode: {formatMonthName(previewMode === 'siswa' ? studentMonth : teacherMonth)}
                </div>
                <div className="text-[11px] text-slate-400">
                  Tahun Ajaran: {schoolConfig?.tahunAjaran || '2026/2027'} ({schoolConfig?.semester || 'Ganjil'})
                </div>
                {previewMode === 'siswa' && (
                  <div className="text-[11px] text-indigo-600 font-bold">
                    Kelas: {effectiveStudentClass || 'Seluruh Siswa'}
                  </div>
                )}
              </div>
            </div>

            {/* Title */}
            <div className="text-center my-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                REKAPITULASI KEHADIRAN {previewMode === 'siswa' ? 'SISWA' : 'GURU'} BULANAN
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Dicatat melalui Mesin Presensi QR Code & Tap RFID Otomatis
              </p>
            </div>

            {/* Table Siswa */}
            {previewMode === 'siswa' ? (
              <table className="w-full text-left text-xs border border-slate-300">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 border-b border-slate-300 font-bold uppercase text-[10px] tracking-wider">
                    <th className="py-2 px-3 border-r border-slate-300 w-10 text-center">No</th>
                    <th className="py-2 px-3 border-r border-slate-300">NISN</th>
                    <th className="py-2 px-3 border-r border-slate-300">Nama Siswa</th>
                    <th className="py-2 px-3 border-r border-slate-300 text-center">Kelas</th>
                    <th className="py-2 px-2 border-r border-slate-300 text-center text-emerald-700 bg-emerald-50/50">Hadir</th>
                    <th className="py-2 px-2 border-r border-slate-300 text-center text-amber-700 bg-amber-50/50">Sakit</th>
                    <th className="py-2 px-2 border-r border-slate-300 text-center text-sky-700 bg-sky-50/50">Izin</th>
                    <th className="py-2 px-2 border-r border-slate-300 text-center text-rose-700 bg-rose-50/50">Alfa</th>
                    <th className="py-2 px-3 text-right">Persentase</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {studentStats.map((st, idx) => (
                    <tr key={st.id} className="hover:bg-slate-50/50">
                      <td className="py-2 px-3 border-r border-slate-200 text-center font-mono">{idx + 1}</td>
                      <td className="py-2 px-3 border-r border-slate-200 font-mono text-slate-600">{st.nisn}</td>
                      <td className="py-2 px-3 border-r border-slate-200 font-semibold text-slate-900">{st.nama}</td>
                      <td className="py-2 px-3 border-r border-slate-200 text-center">{st.kelas}</td>
                      <td className="py-2 px-2 border-r border-slate-200 text-center font-bold text-emerald-600">{st.hadir}</td>
                      <td className="py-2 px-2 border-r border-slate-200 text-center text-amber-600">{st.sakit}</td>
                      <td className="py-2 px-2 border-r border-slate-200 text-center text-sky-600">{st.izin}</td>
                      <td className="py-2 px-2 border-r border-slate-200 text-center text-rose-600">{st.alfa}</td>
                      <td className="py-2 px-3 text-right font-bold text-slate-800">{st.persentase}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              /* Table Guru */
              <table className="w-full text-left text-xs border border-slate-300">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 border-b border-slate-300 font-bold uppercase text-[10px] tracking-wider">
                    <th className="py-2 px-3 border-r border-slate-300 w-10 text-center">No</th>
                    <th className="py-2 px-3 border-r border-slate-300">NIP</th>
                    <th className="py-2 px-3 border-r border-slate-300">Nama Guru / Pendidik</th>
                    <th className="py-2 px-3 border-r border-slate-300 text-center">Mata Pelajaran</th>
                    <th className="py-2 px-2 border-r border-slate-300 text-center text-emerald-700 bg-emerald-50/50">Hadir</th>
                    <th className="py-2 px-2 border-r border-slate-300 text-center text-amber-700 bg-amber-50/50">Sakit</th>
                    <th className="py-2 px-2 border-r border-slate-300 text-center text-sky-700 bg-sky-50/50">Izin</th>
                    <th className="py-2 px-2 border-r border-slate-300 text-center text-rose-700 bg-rose-50/50">Alfa</th>
                    <th className="py-2 px-3 text-right">Persentase</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {teacherStats.map((tc, idx) => (
                    <tr key={tc.id} className="hover:bg-slate-50/50">
                      <td className="py-2 px-3 border-r border-slate-200 text-center font-mono">{idx + 1}</td>
                      <td className="py-2 px-3 border-r border-slate-200 font-mono text-slate-600">{tc.nip}</td>
                      <td className="py-2 px-3 border-r border-slate-200 font-semibold text-slate-900">{tc.nama}</td>
                      <td className="py-2 px-3 border-r border-slate-200 text-center">{tc.mapel}</td>
                      <td className="py-2 px-2 border-r border-slate-200 text-center font-bold text-emerald-600">{tc.hadir}</td>
                      <td className="py-2 px-2 border-r border-slate-200 text-center text-amber-600">{tc.sakit}</td>
                      <td className="py-2 px-2 border-r border-slate-200 text-center text-sky-600">{tc.izin}</td>
                      <td className="py-2 px-2 border-r border-slate-200 text-center text-rose-600">{tc.alfa}</td>
                      <td className="py-2 px-3 text-right font-bold text-slate-800">{tc.persentase}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Tanda Tangan Resmi Pengesahan */}
            <div className="grid grid-cols-2 gap-8 mt-12 pt-6 text-xs text-slate-800">
              <div className="text-center">
                <p className="text-slate-500">Mengetahui,</p>
                <p className="font-bold">Kepala {schoolConfig?.namaSekolah || 'SMAN 1 Teladan'}</p>
                <div className="h-20 flex items-center justify-center">
                  <span className="text-[10px] text-slate-300 italic">[ Tanda Tangan & Cap Sekolah ]</span>
                </div>
                <p className="font-bold underline">{schoolConfig?.kepalaSekolah || 'Dr. H. Bambang Sutrisno, M.Pd.'}</p>
                <p className="font-mono text-[10px] text-slate-500">NIP. {schoolConfig?.nipKepalaSekolah || '19680715 199303 1 005'}</p>
              </div>

              <div className="text-center">
                <p className="text-slate-500">Kota Teladan, {new Date().toLocaleDateString('id-ID')}</p>
                <p className="font-bold">{previewMode === 'siswa' ? 'Wali Kelas / Petugas Presensi' : 'Koordinator Kepegawaian'}</p>
                <div className="h-20 flex items-center justify-center">
                  <span className="text-[10px] text-slate-300 italic">[ Tanda Tangan Digital ]</span>
                </div>
                <p className="font-bold underline">{previewMode === 'siswa' ? 'Drs. H. Mulyadi, M.Pd.' : 'Rian Pratama, S.Pd.'}</p>
                <p className="font-mono text-[10px] text-slate-500">NIP. 19780512 200501 1 002</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
