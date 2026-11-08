import React, { useState } from 'react';
import { newId } from '../utils/id';
import { todayLocal } from '../utils/date';
import { 
  CalendarOff, 
  Plus, 
  Trash2, 
  Calendar, 
  Tag, 
  X, 
  Sparkles, 
  Wand2, 
  CheckCircle2, 
  CalendarDays,
  ShieldAlert,
  Info
} from 'lucide-react';

// Daftar Libur Nasional Indonesia (Kalender Standar)
const DAFTAR_LIBUR_NASIONAL = [
  { tanggal: '2026-01-01', keterangan: 'Tahun Baru Masehi 2026', tipe: 'Nasional' },
  { tanggal: '2026-01-20', keterangan: 'Isra Mikraj Nabi Muhammad SAW', tipe: 'Keagamaan' },
  { tanggal: '2026-02-17', keterangan: 'Tahun Baru Imlek 2577 Kongzili', tipe: 'Keagamaan' },
  { tanggal: '2026-03-20', keterangan: 'Hari Suci Nyepi Tahun Baru Saka 1948', tipe: 'Keagamaan' },
  { tanggal: '2026-03-21', keterangan: 'Hari Raya Idul Fitri 1447 H (Hari 1)', tipe: 'Keagamaan' },
  { tanggal: '2026-03-22', keterangan: 'Hari Raya Idul Fitri 1447 H (Hari 2)', tipe: 'Keagamaan' },
  { tanggal: '2026-04-03', keterangan: 'Wafat Yesus Kristus', tipe: 'Keagamaan' },
  { tanggal: '2026-04-05', keterangan: 'Hari Paskah', tipe: 'Keagamaan' },
  { tanggal: '2026-05-01', keterangan: 'Hari Buruh Internasional', tipe: 'Nasional' },
  { tanggal: '2026-05-14', keterangan: 'Kenaikan Yesus Kristus', tipe: 'Keagamaan' },
  { tanggal: '2026-05-27', keterangan: 'Hari Raya Idul Adha 1447 H', tipe: 'Keagamaan' },
  { tanggal: '2026-05-31', keterangan: 'Hari Raya Waisak 2570 BE', tipe: 'Keagamaan' },
  { tanggal: '2026-06-01', keterangan: 'Hari Lahir Pancasila', tipe: 'Nasional' },
  { tanggal: '2026-06-16', keterangan: 'Tahun Baru Islam 1448 H', tipe: 'Keagamaan' },
  { tanggal: '2026-08-17', keterangan: 'Hari Kemerdekaan Republik Indonesia ke-81', tipe: 'Nasional' },
  { tanggal: '2026-08-25', keterangan: 'Maulid Nabi Muhammad SAW', tipe: 'Keagamaan' },
  { tanggal: '2026-12-25', keterangan: 'Hari Raya Natal', tipe: 'Nasional' },
];

export default function HariLibur({ holidays, onAddHoliday, onDeleteHoliday, onBulkAddHolidays }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [autoModalOpen, setAutoModalOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  // Form State Tambah Manual
  const [formData, setFormData] = useState({
    tanggal: todayLocal(),
    keterangan: '',
    tipe: 'Nasional',
  });

  // Generator State
  const [genYear, setGenYear] = useState('2026');
  const [genMonths, setGenMonths] = useState('all'); // 'all' atau bulan 1-12
  const [includeSabtu, setIncludeSabtu] = useState(true);
  const [includeMinggu, setIncludeMinggu] = useState(true);
  const [includeNasional, setIncludeNasional] = useState(true);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.keterangan) return;
    onAddHoliday({
      ...formData,
      id: newId('HOL')
    });
    setModalOpen(false);
    setFormData({
      tanggal: todayLocal(),
      keterangan: '',
      tipe: 'Nasional',
    });
  };

  // Fungsi Auto-Generate Libur Sabtu, Minggu & Libur Nasional
  const handleExecuteAutoGenerate = () => {
    const year = parseInt(genYear, 10) || 2026;
    const existingDates = new Set(holidays.map(h => h.tanggal));
    const newItems = [];

    // 1. Tambah Libur Nasional jika dicentang
    if (includeNasional) {
      DAFTAR_LIBUR_NASIONAL.forEach(nat => {
        // Sesuaikan tahun jika user memilih tahun berbeda
        const natDate = `${year}-${nat.tanggal.slice(5)}`;
        if (!existingDates.has(natDate)) {
          newItems.push({
            id: `HOL-NAT-${natDate.replace(/-/g, '')}`,
            tanggal: natDate,
            keterangan: nat.keterangan,
            tipe: nat.tipe
          });
          existingDates.add(natDate);
        }
      });
    }

    // 2. Tambah Libur Akhir Pekan (Sabtu & Minggu)
    if (includeSabtu || includeMinggu) {
      const startMonth = genMonths === 'all' ? 0 : parseInt(genMonths, 10) - 1;
      const endMonth = genMonths === 'all' ? 11 : parseInt(genMonths, 10) - 1;

      for (let m = startMonth; m <= endMonth; m++) {
        // Tentukan jumlah hari di bulan m
        const daysInMonth = new Date(year, m + 1, 0).getDate();
        for (let d = 1; d <= daysInMonth; d++) {
          const currentDate = new Date(year, m, d);
          const dayOfWeek = currentDate.getDay(); // 0: Minggu, 6: Sabtu

          const isSunday = dayOfWeek === 0;
          const isSaturday = dayOfWeek === 6;

          if ((isSaturday && includeSabtu) || (isSunday && includeMinggu)) {
            const formattedDate = `${year}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            if (!existingDates.has(formattedDate)) {
              newItems.push({
                id: `HOL-WKND-${formattedDate.replace(/-/g, '')}`,
                tanggal: formattedDate,
                keterangan: isSunday ? 'Libur Akhir Pekan (Minggu)' : 'Libur Akhir Pekan (Sabtu)',
                tipe: 'Akhir Pekan'
              });
              existingDates.add(formattedDate);
            }
          }
        }
      }
    }

    if (newItems.length > 0) {
      if (onBulkAddHolidays) {
        onBulkAddHolidays(newItems);
      } else {
        newItems.forEach(item => onAddHoliday(item));
      }
      setStatusMessage(`Berhasil mengenerate ${newItems.length} hari libur otomatis untuk tahun ${year}!`);
    } else {
      setStatusMessage('Semua tanggal pada periode tersebut sudah tercatat sebagai hari libur.');
    }

    setAutoModalOpen(false);
    setTimeout(() => setStatusMessage(null), 4000);
  };

  // Sort holidays chronologically
  const sortedHolidays = [...holidays].sort((a, b) => new Date(a.tanggal) - new Date(b.tanggal));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CalendarOff className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Manajemen Hari Libur & Kalender</h2>
            <span className="px-2 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-700 rounded-md">
              {holidays.length} Hari Libur Ditetapkan
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Pengecualian hari libur agar siswa dan guru tidak terhitung alfa pada tanggal tersebut.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Tombol Auto Generate */}
          <button
            onClick={() => setAutoModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 rounded-xl text-xs font-bold transition-all shadow-xs"
          >
            <Wand2 className="w-3.5 h-3.5 text-indigo-600" />
            <span>Auto Generate Libur</span>
          </button>

          {/* Tombol Tambah Manual */}
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Manual</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Grid of Holidays */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {sortedHolidays.map((h) => (
          <div key={h.id} className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col justify-between space-y-3 hover:border-slate-300 transition-colors">
            <div>
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                  h.tipe === 'Nasional' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                  h.tipe === 'Keagamaan' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                  h.tipe === 'Akhir Pekan' ? 'bg-purple-50 text-purple-700 border border-purple-200' :
                  'bg-indigo-50 text-indigo-700 border border-indigo-200'
                }`}>
                  {h.tipe}
                </span>
                <button
                  onClick={() => onDeleteHoliday(h.id)}
                  className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                  title="Hapus hari libur"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mt-2 line-clamp-2 leading-snug">{h.keterangan}</h4>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-mono text-slate-600 pt-2 border-t border-slate-100">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>{h.tanggal}</span>
            </div>
          </div>
        ))}
      </div>

      {/* MODAL AUTO GENERATE SABTU, MINGGU & LIBUR NASIONAL */}
      {autoModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Wand2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Auto Generate Hari Libur</h3>
                  <p className="text-[11px] text-slate-500">Buat jadwal libur akhir pekan & nasional otomatis</p>
                </div>
              </div>
              <button 
                onClick={() => setAutoModalOpen(false)} 
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Pilih Tahun</label>
                  <select
                    value={genYear}
                    onChange={(e) => setGenYear(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-bold text-slate-800"
                  >
                    <option value="2025">Tahun 2025</option>
                    <option value="2026">Tahun 2026</option>
                    <option value="2027">Tahun 2027</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Periode Bulan</label>
                  <select
                    value={genMonths}
                    onChange={(e) => setGenMonths(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-semibold text-slate-800"
                  >
                    <option value="all">Sepanjang Tahun (12 Bulan)</option>
                    <option value="1">Januari</option>
                    <option value="2">Februari</option>
                    <option value="3">Maret</option>
                    <option value="4">April</option>
                    <option value="5">Mei</option>
                    <option value="6">Juni</option>
                    <option value="7">Juli</option>
                    <option value="8">Agustus</option>
                    <option value="9">September</option>
                    <option value="10">Oktober</option>
                    <option value="11">November</option>
                    <option value="12">Desember</option>
                  </select>
                </div>
              </div>

              {/* Opsi Checklist */}
              <div className="space-y-2.5 pt-1">
                <label className="font-semibold text-slate-700 block">Jenis Libur Yang Dihasilkan:</label>

                <label className="flex items-center gap-2.5 p-2.5 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-200/80 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={includeNasional}
                    onChange={(e) => setIncludeNasional(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500"
                  />
                  <div>
                    <span className="font-bold text-slate-800 block">Libur Nasional & Keagamaan Resmi</span>
                    <span className="text-[10px] text-slate-500">17 hari libur resmi Indonesia (Kemerdekaan, Idul Fitri, dll)</span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-2.5 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-200/80 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={includeMinggu}
                    onChange={(e) => setIncludeMinggu(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500"
                  />
                  <div>
                    <span className="font-bold text-slate-800 block">Setiap Hari Minggu</span>
                    <span className="text-[10px] text-slate-500">Libur akhir pekan rutin seluruh hari Minggu</span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-2.5 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-200/80 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={includeSabtu}
                    onChange={(e) => setIncludeSabtu(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500"
                  />
                  <div>
                    <span className="font-bold text-slate-800 block">Setiap Hari Sabtu (5 Hari Kerja)</span>
                    <span className="text-[10px] text-slate-500">Aktifkan jika sekolah menganut sistem 5 hari kerja (Senin - Jumat)</span>
                  </div>
                </label>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAutoModalOpen(false)}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleExecuteAutoGenerate}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-xs flex items-center gap-1.5"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Generate Sekarang</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah Manual */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full border border-slate-200 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Tambah Hari Libur Manual</h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Tanggal Libur</label>
                <input
                  type="date"
                  required
                  value={formData.tanggal}
                  onChange={(e) => setFormData({ ...formData, tanggal: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-sans"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Keterangan Hari Libur</label>
                <input
                  type="text"
                  required
                  value={formData.keterangan}
                  onChange={(e) => setFormData({ ...formData, keterangan: e.target.value })}
                  placeholder="Misal: Libur Semester Ganjil"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Kategori Tipe</label>
                <select
                  value={formData.tipe}
                  onChange={(e) => setFormData({ ...formData, tipe: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                >
                  <option value="Nasional">Hari Libur Nasional</option>
                  <option value="Keagamaan">Hari Libur Keagamaan</option>
                  <option value="Khusus Sekolah">Hari Libur Khusus Sekolah</option>
                  <option value="Akhir Pekan">Libur Akhir Pekan</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3 py-2 bg-slate-100 text-slate-700 rounded-lg font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold shadow-xs"
                >
                  Simpan Hari Libur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
