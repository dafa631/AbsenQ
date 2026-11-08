import React, { useState } from 'react';
import { 
  Settings, 
  School, 
  Clock, 
  Calendar, 
  Save, 
  Upload, 
  CheckCircle2, 
  Image as ImageIcon,
  ShieldCheck,
  Building,
  RotateCcw,
  UserX
} from 'lucide-react';
import { runAlfaNow } from '../services/api';

const HARI_LIST = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export default function PengaturanSekolah({ schoolConfig, onSaveConfig }) {
  const [formData, setFormData] = useState({ ...schoolConfig });
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [alfaRunning, setAlfaRunning] = useState(false);
  const [alfaResult, setAlfaResult] = useState(null); // { success, text }

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleToggleHari = (hari) => {
    setFormData(prev => {
      const exists = prev.hariKerja.includes(hari);
      const updated = exists 
        ? prev.hariKerja.filter(h => h !== hari)
        : [...prev.hariKerja, hari];
      return { ...prev, hariKerja: updated };
    });
  };

  const handleSetPresetHari = (preset) => {
    if (preset === 5) {
      setFormData(prev => ({ ...prev, hariKerja: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'] }));
    } else if (preset === 6) {
      setFormData(prev => ({ ...prev, hariKerja: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] }));
    }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        handleChange('logoUrl', evt.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRunAlfa = async () => {
    if (!window.confirm('Catat alfa sekarang untuk semua siswa aktif yang belum punya catatan presensi hari ini?\n\nPastikan pengaturan di bawah sudah DISIMPAN dan hari ini memang hari efektif sekolah.')) return;
    setAlfaRunning(true);
    setAlfaResult(null);
    try {
      const res = await runAlfaNow();
      if (res.status === 'done') {
        const wa = res.whatsapp === 'sending' ? ' Pesan WhatsApp sedang dikirim di latar belakang.' : '';
        setAlfaResult({ success: true, text: `${res.created} siswa dicatat alfa untuk ${res.date}.${wa}` });
      } else {
        setAlfaResult({ success: false, text: res.reason });
      }
    } catch (err) {
      setAlfaResult({ success: false, text: err.message });
    } finally {
      setAlfaRunning(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveConfig(formData);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Pengaturan Umum Sekolah</h2>
            <span className="px-2 py-0.5 text-[10px] font-semibold bg-indigo-50 text-indigo-700 rounded-md border border-indigo-100">
              Superadmin Only
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Konfigurasi identitas sekolah, logo, kalender tahun ajaran, jam presensi masuk/pulang, dan hari kerja efektif.
          </p>
        </div>

        {saveSuccess && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-semibold animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Pengaturan Berhasil Disimpan!</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 text-xs">
        {/* Section 1: Identitas & Logo Sekolah */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-slate-900 font-bold">
            <School className="w-4 h-4 text-indigo-600" />
            <span>Identitas & Logo Resmi Sekolah</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            {/* Logo Preview & Uploader */}
            <div className="md:col-span-4 flex flex-col items-center justify-center p-4 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center space-y-2.5">
              <div className="w-20 h-20 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-center overflow-hidden relative">
                {formData.logoUrl ? (
                  <img src={formData.logoUrl} alt="Logo Sekolah" className="w-full h-full object-contain p-1.5" />
                ) : (
                  <School className="w-10 h-10 text-indigo-600" />
                )}
              </div>

              <div>
                <span className="font-semibold text-slate-800 block text-[11px]">Logo Sekolah</span>
                <span className="text-[10px] text-slate-400">Format PNG / JPG transparan</span>
              </div>

              <div className="flex items-center gap-2">
                <label className="cursor-pointer px-3 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-semibold transition-all shadow-2xs">
                  <span>Unggah Logo</span>
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
                {formData.logoUrl && (
                  <button
                    type="button"
                    onClick={() => handleChange('logoUrl', '')}
                    className="p-1 text-slate-400 hover:text-rose-600 rounded"
                    title="Reset ke Default"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Inputs Identitas */}
            <div className="md:col-span-8 space-y-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nama Resmi Sekolah</label>
                <input
                  type="text"
                  required
                  value={formData.namaSekolah}
                  onChange={(e) => handleChange('namaSekolah', e.target.value)}
                  placeholder="SMAN 1 Teladan"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Alamat Lengkap (Kop Laporan PDF)</label>
                <input
                  type="text"
                  value={formData.alamatSekolah}
                  onChange={(e) => handleChange('alamatSekolah', e.target.value)}
                  placeholder="Jl. Pendidikan No. 45, Kota Teladan"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Nomor Telepon / Kontak</label>
                  <input
                    type="text"
                    value={formData.telepon}
                    onChange={(e) => handleChange('telepon', e.target.value)}
                    placeholder="(021) 7890123"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Website Sekolah</label>
                  <input
                    type="text"
                    value={formData.website}
                    onChange={(e) => handleChange('website', e.target.value)}
                    placeholder="sman1teladan.sch.id"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Pejabat Pengesah Laporan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Nama Kepala Sekolah</label>
              <input
                type="text"
                value={formData.kepalaSekolah}
                onChange={(e) => handleChange('kepalaSekolah', e.target.value)}
                placeholder="Dr. H. Bambang Sutrisno, M.Pd."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white font-medium"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">NIP Kepala Sekolah</label>
              <input
                type="text"
                value={formData.nipKepalaSekolah}
                onChange={(e) => handleChange('nipKepalaSekolah', e.target.value)}
                placeholder="19680715 199303 1 005"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white font-mono"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Tahun Ajaran & Semester */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-slate-900 font-bold">
            <Calendar className="w-4 h-4 text-indigo-600" />
            <span>Tahun Ajaran & Periode Akademik</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Tahun Ajaran Aktif</label>
              <input
                type="text"
                value={formData.tahunAjaran}
                onChange={(e) => handleChange('tahunAjaran', e.target.value)}
                placeholder="Contoh: 2026/2027"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white font-bold text-slate-900"
              />
              <p className="text-[10px] text-slate-400 mt-1">Ditampilkan pada kop laporan dan banner dashboard.</p>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Semester</label>
              <select
                value={formData.semester}
                onChange={(e) => handleChange('semester', e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-semibold text-slate-800"
              >
                <option value="Ganjil">Semester Ganjil</option>
                <option value="Genap">Semester Genap</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 3: Jam Masuk & Jam Keluar */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-slate-900 font-bold">
            <Clock className="w-4 h-4 text-indigo-600" />
            <span>Jam Operasional & Toleransi Presensi</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Jam Masuk Sekolah</label>
              <input
                type="time"
                required
                value={formData.jamMasuk}
                onChange={(e) => handleChange('jamMasuk', e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-mono font-bold text-slate-900"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Waktu mulai presensi masuk</span>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Toleransi Keterlambatan</label>
              <input
                type="time"
                required
                value={formData.toleransiKeterlambatan}
                onChange={(e) => handleChange('toleransiKeterlambatan', e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-mono font-bold text-amber-600"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Lewat jam ini tercatat 'Terlambat'</span>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Jam Pulang / Keluar</label>
              <input
                type="time"
                required
                value={formData.jamPulang}
                onChange={(e) => handleChange('jamPulang', e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-mono font-bold text-indigo-600"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Waktu dibukanya presensi pulang</span>
            </div>
          </div>
        </div>

        {/* Section 3b: Alfa Otomatis */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-slate-900 font-bold">
            <UserX className="w-4 h-4 text-rose-600" />
            <span>Pencatatan Alfa Otomatis</span>
          </div>

          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(formData.autoAlfa)}
              onChange={(e) => handleChange('autoAlfa', e.target.checked)}
              className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
            />
            <span>
              <span className="font-semibold text-slate-800 block">Catat siswa yang belum presensi sebagai Alfa</span>
              <span className="text-[11px] text-slate-500">
                Setiap hari kerja setelah batas jam di bawah, siswa aktif tanpa catatan presensi (hadir, sakit, izin, dispensasi) dicatat Alfa oleh server.
                Hari libur dan hari di luar hari kerja dilewati. Jika belum ada satu pun presensi masuk hari itu, proses dilewati.
                Siswa yang scan setelah dicatat alfa otomatis dikoreksi menjadi Hadir (terlambat).
              </span>
            </span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Batas Jam Alfa (WIB)</label>
              <input
                type="time"
                value={formData.jamBatasAlfa || '09:00'}
                onChange={(e) => handleChange('jamBatasAlfa', e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-mono font-bold text-rose-600"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Tanpa presensi hingga jam ini = Alfa</span>
            </div>
            <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="button"
                onClick={handleRunAlfa}
                disabled={alfaRunning}
                className="px-3 py-2 bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-700 border border-rose-200 rounded-lg font-semibold"
              >
                {alfaRunning ? 'Memproses...' : 'Catat Alfa Sekarang'}
              </button>
              <span className="text-[10px] text-slate-400">Simpan pengaturan terlebih dahulu sebelum menjalankan.</span>
            </div>
          </div>

          {alfaResult && (
            <div className={`p-3 border rounded-xl text-xs ${
              alfaResult.success
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}>
              {alfaResult.text}
            </div>
          )}

          <p className="text-[11px] text-slate-400">
            Kirim pesan WhatsApp ke orang tua untuk alfa diatur di halaman WhatsApp Gateway.
          </p>
        </div>

        {/* Section 4: Hari Kerja Efektif */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 text-slate-900 font-bold">
              <Calendar className="w-4 h-4 text-indigo-600" />
              <span>Hari Kerja Efektif Sekolah ({formData.hariKerja.length} Hari)</span>
            </div>

            {/* Presets */}
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-semibold text-slate-400">Pilihan Cepat:</span>
              <button
                type="button"
                onClick={() => handleSetPresetHari(5)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-all ${
                  formData.hariKerja.length === 5 && !formData.hariKerja.includes('Sabtu')
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                5 Hari (Senin - Jumat)
              </button>
              <button
                type="button"
                onClick={() => handleSetPresetHari(6)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-all ${
                  formData.hariKerja.length === 6 && formData.hariKerja.includes('Sabtu')
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                6 Hari (Senin - Sabtu)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
            {HARI_LIST.map((hari) => {
              const isChecked = formData.hariKerja.includes(hari);
              return (
                <button
                  type="button"
                  key={hari}
                  onClick={() => handleToggleHari(hari)}
                  className={`p-3 rounded-xl border text-center transition-all ${
                    isChecked
                      ? 'bg-slate-900 text-white font-bold shadow-xs border-slate-900'
                      : 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                >
                  <div className="text-xs font-semibold">{hari}</div>
                  <div className="text-[10px] mt-0.5 opacity-80">
                    {isChecked ? 'Aktif KBM' : 'Libur'}
                  </div>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-400">
            Sistem otomatis mengecualikan hari non-aktif agar siswa tidak tercatat alfa di luar hari kerja sekolah.
          </p>
        </div>

        {/* Submit Actions Bar */}
        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <span className="text-[11px] text-slate-500 font-medium">
            Perubahan konfigurasi akan langsung diterapkan ke seluruh sistem presensi.
          </span>
          <button
            type="submit"
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold text-xs shadow-xs transition-all active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>Simpan Semua Pengaturan</span>
          </button>
        </div>
      </form>
    </div>
  );
}

