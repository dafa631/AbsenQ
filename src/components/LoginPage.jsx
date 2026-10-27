import React, { useState } from 'react';
import bcrypt from 'bcryptjs';
import { 
  School, 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  ShieldCheck, 
  AlertCircle,
  User,
  ClipboardCheck,
  X,
  Search,
  CheckCircle2,
  Calendar,
  Upload,
  FileText
} from 'lucide-react';

export default function LoginPage({ 
  onLogin, 
  petugasList = [], 
  teachers = [], 
  classesDetail = [],
  schoolConfig,
  students = [],
  attendance = [],
  onAjukanIzin
}) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Modal State for Portal Layanan Publik (Izin & Cek Kehadiran)
  const [layananModal, setLayananModal] = useState(null); // 'izin' | 'cek' | null
  const [successNotif, setSuccessNotif] = useState(null);
  const [layananError, setLayananError] = useState(null);

  // Form Pengajuan Izin Publik
  const [formIzin, setFormIzin] = useState({
    nama: '',
    kelas: classesDetail?.[0]?.nama || 'XII MIPA 1',
    jenis: 'Sakit',
    keterangan: '',
    tanggal: new Date().toISOString().split('T')[0],
    fileLampiran: null,
    fileName: ''
  });

  // Search Cek Kehadiran
  const [searchNisn, setSearchNisn] = useState('');
  const [searchResult, setSearchResult] = useState(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setFormIzin(prev => ({
          ...prev,
          fileLampiran: reader.result,
          fileName: file.name
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLayananIzinSubmit = (e) => {
    e.preventDefault();
    setLayananError(null);

    if (!formIzin.fileLampiran) {
      setLayananError('Upload Surat Sakit / Bukti Izin wajib diisi!');
      return;
    }

    if (onAjukanIzin) {
      onAjukanIzin({
        id: `IZN-${Date.now().toString().slice(-4)}`,
        nama: formIzin.nama,
        kelas: formIzin.kelas,
        tipe: formIzin.jenis,
        jenis: formIzin.jenis,
        alasan: formIzin.keterangan,
        keterangan: formIzin.keterangan,
        tanggalMulai: formIzin.tanggal,
        tanggalSelesai: formIzin.tanggal,
        status: 'Menunggu Review',
        lampiran: formIzin.fileName || (formIzin.jenis === 'Sakit' ? 'surat_keterangan_dokter.pdf' : null),
        fileData: null,
        dokumenBukti: formIzin.fileName || 'surat_keterangan.pdf',
        createdAt: new Date().toISOString()
      });
    }
    setSuccessNotif('Pengajuan izin berhasil dikirim ke Wali Kelas!');
    setTimeout(() => {
      setSuccessNotif(null);
      setLayananModal(null);
      setFormIzin({
        nama: '',
        kelas: classesDetail?.[0]?.nama || 'XII MIPA 1',
        jenis: 'Sakit',
        keterangan: '',
        tanggal: new Date().toISOString().split('T')[0],
        fileLampiran: null,
        fileName: ''
      });
    }, 2000);
  };

  const handleCekKehadiran = (e) => {
    e.preventDefault();
    const query = searchNisn.trim().toLowerCase();
    if (!query) return;

    const matchedStudent = students.find(s => 
      s.nisn.toLowerCase() === query || s.nama.toLowerCase().includes(query)
    );

    if (matchedStudent) {
      const logs = attendance.filter(a => a.studentId === matchedStudent.id || a.nama === matchedStudent.nama);
      setSearchResult({ student: matchedStudent, logs });
    } else {
      setSearchResult({ notFound: true });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);

    try {
      await new Promise(resolve => setTimeout(resolve, 600));
      const cleanId = identifier.trim().toLowerCase();
      const cleanPass = password.trim();

      if (!cleanId || !cleanPass) {
        setErrorMsg('Silakan masukkan username/email dan kata sandi.');
        setIsLoading(false);
        return;
      }

      // Check user in database
      const matched = petugasList.find(p =>
        (p.username && p.username.toLowerCase() === cleanId) || 
        (p.email && p.email.toLowerCase() === cleanId)
      );

      if (matched) {
        const passwordOk = await bcrypt.compare(cleanPass, matched.password || cleanPass);

        if (passwordOk) {
          // 1. If role is Superadmin -> Full access
          if (matched.role === 'superadmin') {
            onLogin({
              id: matched.id,
              username: matched.username,
              name: matched.nama || 'Super Administrator',
              email: matched.email,
              role: 'superadmin',
              assignedClass: null,
              guruId: null,
              jabatan: 'Kepala Sekolah & Administrator Utama'
            });
            return;
          }

          // 2. If account is linked to a teacher
          if (matched.guruId) {
            const guru = teachers.find(t => t.id === matched.guruId);
            // Check if teacher is assigned to any class in Data Kelas
            const assignedClassObj = classesDetail.find(c => c.waliKelasGuruId === matched.guruId);

            if (assignedClassObj) {
              // DETECTED: Akun terhubung ke guru yang menjadi Wali Kelas!
              onLogin({
                id: matched.id,
                username: matched.username,
                name: guru ? guru.nama : matched.nama,
                email: matched.email,
                role: 'walikelas',
                assignedClass: assignedClassObj.nama,
                guruId: matched.guruId,
                jabatan: `Wali Kelas ${assignedClassObj.nama}`
              });
              return;
            } else {
              // Guru terhubung tapi belum ditugaskan sebagai wali kelas
              onLogin({
                id: matched.id,
                username: matched.username,
                name: guru ? guru.nama : matched.nama,
                email: matched.email,
                role: 'petugas',
                assignedClass: null,
                guruId: matched.guruId,
                jabatan: 'Guru Pengajar (Bukan Wali Kelas)'
              });
              return;
            }
          }

          // 3. Regular admin / petugas piket without teacher link
          onLogin({
            id: matched.id,
            username: matched.username,
            name: matched.nama || 'Petugas Presensi',
            email: matched.email,
            role: 'petugas',
            assignedClass: null,
            guruId: null,
            jabatan: 'Petugas Piket Gerbang'
          });
        } else {
          setErrorMsg('Kata sandi yang Anda masukkan salah. Silakan coba lagi.');
          setIsLoading(false);
        }
      } else {
        setErrorMsg('Akun tidak terdaftar dalam data petugas. Hubungi Administrator.');
        setIsLoading(false);
      }
    } catch (err) {
      setErrorMsg('Terjadi kesalahan saat login. Coba lagi.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center p-4 relative overflow-hidden font-sans selection:bg-indigo-100 selection:text-indigo-900">
      {/* Background Decor */}
      <div className="absolute inset-0 bg-[radial-gradient(#E2E8F0_1px,transparent_1px)] [background-size:24px_24px] opacity-70 pointer-events-none"></div>
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-indigo-100/50 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-emerald-100/40 rounded-full blur-3xl pointer-events-none"></div>

      {/* Main Container */}
      <div className="w-full max-w-md relative z-10 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-200/80 mb-1 overflow-hidden p-1.5">
            {schoolConfig?.logoUrl ? (
              <img src={schoolConfig.logoUrl} alt="Logo" className="w-full h-full object-contain" />
            ) : (
              <School className="w-7 h-7" />
            )}
          </div>
          <div>
            <div className="flex items-center justify-center gap-2">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">PresensiQ</h1>
            </div>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              Sistem Presensi Sekolah QR Code & RFID Terpadu
            </p>
            <p className="text-[11px] text-slate-400 font-semibold tracking-wider uppercase mt-0.5">
              {schoolConfig?.namaSekolah || 'SMAN 1 TELADAN'}
            </p>
          </div>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-7 shadow-xs">
          <div className="mb-5 pb-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Masuk ke Akun Anda</h2>
              <p className="text-xs text-slate-500 mt-0.5">Masukkan username atau email terdaftar untuk melanjutkan.</p>
            </div>
            <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-400">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
            </div>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Input Identifier (Username or Email) */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1.5">
                Username atau Alamat Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="superadmin / mulyadi / piket"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-900 font-medium transition-all"
                  autoFocus
                />
              </div>
            </div>

            {/* Input Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="font-semibold text-slate-700">Password</label>
                <a 
                  href="#help" 
                  onClick={(e) => { 
                    e.preventDefault(); 
                    alert("Silakan hubungi administrator IT sekolah untuk reset kata sandi akun Anda."); 
                  }} 
                  className="text-[11px] text-indigo-600 hover:text-indigo-700 font-medium"
                >
                  Lupa password?
                </a>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-900 font-medium transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-slate-600 font-medium">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500"
                />
                <span>Ingat saya di perangkat ini</span>
              </label>
            </div>

            {/* Submit Button (Warna biru Bootstrap seperti di foto) */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 bg-[#007bff] hover:bg-[#0069d9] active:scale-[0.99] text-white rounded-xl font-bold text-sm shadow-xs transition-all flex items-center justify-center gap-2 disabled:opacity-70 mt-2"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <span>Login</span>
              )}
            </button>

            {/* Divider & Layanan Publik (Seperti di foto user) */}
            <div className="pt-4 mt-4 border-t border-slate-100">
              <p className="text-center text-xs text-slate-500 font-medium mb-3">
                Atau gunakan layanan berikut
              </p>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setLayananModal('izin')}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 text-slate-800 transition-colors text-xs font-semibold text-left group"
                >
                  <div className="w-6 h-6 rounded-md bg-slate-900 text-white flex items-center justify-center shrink-0">
                    <Mail className="w-3.5 h-3.5" />
                  </div>
                  <span className="group-hover:text-indigo-600 transition-colors">Ajukan Izin / Sakit</span>
                </button>

                <button
                  type="button"
                  onClick={() => setLayananModal('cek')}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 text-slate-800 transition-colors text-xs font-semibold text-left group"
                >
                  <div className="w-6 h-6 rounded-md bg-slate-900 text-white flex items-center justify-center shrink-0">
                    <ClipboardCheck className="w-3.5 h-3.5" />
                  </div>
                  <span className="group-hover:text-indigo-600 transition-colors">Cek Kehadiran Siswa</span>
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Security Footer */}
        <div className="text-center text-[11px] text-slate-400 space-y-1">
          <p className="flex items-center justify-center gap-1.5">
            <Lock className="w-3 h-3 text-slate-400" />
            <span>Koneksi aman terenkripsi SSL 256-Bit</span>
          </p>
          <p>© 2026 PecelProject • All Rights Reserved</p>
        </div>
      </div>

      {/* MODAL LAYANAN: AJUKAN IZIN / SAKIT PUBLIK */}
      {layananModal === 'izin' && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Form Pengajuan Izin / Sakit Siswa</h3>
              </div>
              <button 
                onClick={() => setLayananModal(null)} 
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {successNotif ? (
              <div className="p-6 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                <p className="text-sm font-bold text-slate-800">{successNotif}</p>
                <p className="text-xs text-slate-500">Pemberitahuan otomatis diteruskan ke wali kelas siswa.</p>
              </div>
            ) : (
              <form onSubmit={handleLayananIzinSubmit} className="p-5 space-y-3.5 text-xs">
                {layananError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                    <span>{layananError}</span>
                  </div>
                )}
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Nama Lengkap Siswa</label>
                  <input
                    type="text"
                    required
                    value={formIzin.nama}
                    onChange={(e) => setFormIzin({ ...formIzin, nama: e.target.value })}
                    placeholder="Contoh: Ahmad Fauzi"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Kelas</label>
                    <select
                      value={formIzin.kelas}
                      onChange={(e) => setFormIzin({ ...formIzin, kelas: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                    >
                      {classesDetail.map(c => (
                        <option key={c.id || c.nama} value={c.nama}>{c.nama}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Jenis Keterangan</label>
                    <select
                      value={formIzin.jenis}
                      onChange={(e) => setFormIzin({ ...formIzin, jenis: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                    >
                      <option value="Sakit">Sakit</option>
                      <option value="Izin">Izin Keperluan</option>
                      <option value="Dispensasi">Dispensasi Kegiatan</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tanggal Tidak Hadir</label>
                  <input
                    type="date"
                    required
                    value={formIzin.tanggal}
                    onChange={(e) => setFormIzin({ ...formIzin, tanggal: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-sans"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Alasan / Keterangan</label>
                  <textarea
                    rows={3}
                    required
                    value={formIzin.keterangan}
                    onChange={(e) => setFormIzin({ ...formIzin, keterangan: e.target.value })}
                    placeholder="Tuliskan alasan izin atau diagnosa dokter..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none resize-none"
                  />
                </div>

                {/* Upload Bukti Surat Sakit / Surat Izin (Semua Format) */}
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Upload Surat Sakit / Bukti Izin (Semua Format)
                  </label>
                  <div className="relative border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-xl p-3 text-center transition-colors bg-slate-50/50">
                    <input
                      type="file"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="flex flex-col items-center justify-center gap-1 pointer-events-none">
                      <Upload className="w-5 h-5 text-indigo-500" />
                      {formIzin.fileName ? (
                        <div className="flex items-center gap-1.5 text-xs text-indigo-700 font-semibold">
                          <FileText className="w-3.5 h-3.5" />
                          <span className="truncate max-w-[200px]">{formIzin.fileName}</span>
                        </div>
                      ) : (
                        <>
                          <span className="text-xs text-slate-600 font-medium">
                            Klik atau seret file surat ke sini
                          </span>
                          <span className="text-[10px] text-slate-400">
                            PDF, JPG, PNG, DOCX, scan surat dokter, dll.
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setLayananModal(null)}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-xs"
                  >
                    Kirim Pengajuan
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL LAYANAN: CEK KEHADIRAN SISWA */}
      {layananModal === 'cek' && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Cek Kehadiran Siswa Mandiri</h3>
              </div>
              <button 
                onClick={() => { setLayananModal(null); setSearchResult(null); setSearchNisn(''); }} 
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <form onSubmit={handleCekKehadiran} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={searchNisn}
                    onChange={(e) => setSearchNisn(e.target.value)}
                    placeholder="Masukkan NISN atau Nama Siswa..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-medium"
                    autoFocus
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold shrink-0"
                >
                  Cari
                </button>
              </form>

              {searchResult?.notFound && (
                <div className="p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-center">
                  Data siswa tidak ditemukan. Pastikan NISN atau ejaan nama sudah benar.
                </div>
              )}

              {searchResult?.student && (
                <div className="space-y-3 pt-2">
                  <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900">{searchResult.student.nama}</div>
                      <div className="text-[11px] text-slate-500">Kelas: {searchResult.student.kelas} • NISN: {searchResult.student.nisn}</div>
                    </div>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 font-semibold rounded-md text-[10px]">
                      Terdaftar
                    </span>
                  </div>

                  <div>
                    <h5 className="font-bold text-slate-800 mb-2">Riwayat Presensi Terbaru:</h5>
                    {searchResult.logs.length > 0 ? (
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {searchResult.logs.slice(0, 5).map((log, idx) => (
                          <div key={idx} className="p-2 bg-white border border-slate-100 rounded-lg flex items-center justify-between text-[11px]">
                            <div className="flex items-center gap-2">
                              <Calendar className="w-3.5 h-3.5 text-slate-400" />
                              <span className="font-medium text-slate-700">{log.tanggal}</span>
                            </div>
                            <span className={`px-2 py-0.5 rounded font-semibold text-[10px] ${
                              log.status === 'Hadir' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                              log.status === 'Terlambat' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                              log.status === 'Sakit' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                              'bg-purple-50 text-purple-700 border border-purple-200'
                            }`}>
                              {log.status} {log.jamMasuk ? `(${log.jamMasuk})` : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-400 italic text-[11px]">Belum ada catatan presensi terekam.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
