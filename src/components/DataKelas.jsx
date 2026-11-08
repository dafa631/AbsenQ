import React, { useState } from 'react';
import { newId } from '../utils/id';
import { 
  Building2, 
  Plus, 
  Edit2, 
  Trash2, 
  UserCheck, 
  Search, 
  X, 
  Check, 
  AlertCircle 
} from 'lucide-react';

export default function DataKelas({ 
  classesDetail, 
  teachers, 
  onAddClass, 
  onUpdateClass, 
  onDeleteClass 
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState(null);

  const [formData, setFormData] = useState({
    nama: '',
    tingkat: 'XII',
    jurusan: 'MIPA',
    waliKelasGuruId: '',
  });

  const filteredClasses = classesDetail.filter(c => 
    c.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.jurusan.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenAdd = () => {
    setEditingClass(null);
    setFormData({
      nama: '',
      tingkat: 'XII',
      jurusan: 'MIPA',
      waliKelasGuruId: '',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (cls) => {
    setEditingClass(cls);
    setFormData({
      nama: cls.nama,
      tingkat: cls.tingkat,
      jurusan: cls.jurusan,
      waliKelasGuruId: cls.waliKelasGuruId || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingClass) {
      onUpdateClass({
        ...editingClass,
        ...formData,
        waliKelasGuruId: formData.waliKelasGuruId || null,
      });
    } else {
      onAddClass({
        id: newId('CLS'),
        ...formData,
        waliKelasGuruId: formData.waliKelasGuruId || null,
      });
    }
    setModalOpen(false);
  };

  const getGuruName = (guruId) => {
    if (!guruId) return null;
    const g = teachers.find(t => t.id === guruId);
    return g ? g.nama : null;
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Kelas & Jurusan (Data Kelas)</h2>
            <span className="px-2 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-700 rounded-md">
              {filteredClasses.length} Rombel
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola data rombongan belajar dan tetapkan guru sebagai Wali Kelas untuk hak akses dashboard.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah Kelas</span>
        </button>
      </div>

      {/* Search */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari rombel atau jurusan..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 border-b border-slate-200/80 uppercase font-semibold text-[10px] tracking-wider">
                <th className="py-2.5 px-4">Nama Rombel / Kelas</th>
                <th className="py-2.5 px-3">Tingkat</th>
                <th className="py-2.5 px-3">Jurusan</th>
                <th className="py-2.5 px-3">Wali Kelas yang Ditugaskan</th>
                <th className="py-2.5 px-3">Status Penugasan</th>
                <th className="py-2.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredClasses.map((cls) => {
                const guruName = getGuruName(cls.waliKelasGuruId);
                return (
                  <tr key={cls.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {cls.nama}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700">
                        Kelas {cls.tingkat}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-700">
                      {cls.jurusan}
                    </td>
                    <td className="py-3 px-3">
                      {guruName ? (
                        <div className="flex items-center gap-2">
                          <UserCheck className="w-4 h-4 text-emerald-600" />
                          <span className="font-semibold text-slate-800">{guruName}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">Belum ditugaskan wali kelas</span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        cls.waliKelasGuruId 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {cls.waliKelasGuruId ? 'Terhubung' : 'Kosong'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleOpenEdit(cls)}
                          className="px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-md transition-all border border-transparent hover:border-indigo-100"
                        >
                          Edit Wali Kelas
                        </button>
                        <button
                          onClick={() => onDeleteClass(cls.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md"
                          title="Hapus Kelas"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL EDIT / TAMBAH KELAS */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {editingClass ? `Edit Rombel ${editingClass.nama}` : 'Tambah Rombel Baru'}
                </h3>
                <p className="text-xs text-slate-500">Tentukan nama rombel dan tautkan guru sebagai wali kelas.</p>
              </div>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nama Rombel / Kelas</label>
                <input
                  type="text"
                  required
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  placeholder="Contoh: XII MIPA 1"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tingkat</label>
                  <select
                    value={formData.tingkat}
                    onChange={(e) => setFormData({ ...formData, tingkat: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                  >
                    <option value="X">Kelas X</option>
                    <option value="XI">Kelas XI</option>
                    <option value="XII">Kelas XII</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Jurusan</label>
                  <select
                    value={formData.jurusan}
                    onChange={(e) => setFormData({ ...formData, jurusan: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                  >
                    <option value="MIPA">MIPA / IPA</option>
                    <option value="IPS">IPS</option>
                    <option value="Bahasa">Bahasa</option>
                    <option value="Umum">Umum</option>
                  </select>
                </div>
              </div>

              {/* DROPDOWN WALI KELAS DARI DATA GURU */}
              <div className="p-3 bg-indigo-50/60 border border-indigo-200/80 rounded-xl space-y-1.5">
                <label className="font-bold text-indigo-950 block">
                  Tugaskan Guru sebagai Wali Kelas:
                </label>
                <p className="text-[11px] text-indigo-700 leading-relaxed mb-2">
                  Guru yang dipilih di sini akan otomatis mendapatkan hak akses Dashboard Wali Kelas saat masuk ke sistem.
                </p>
                <select
                  value={formData.waliKelasGuruId}
                  onChange={(e) => setFormData({ ...formData, waliKelasGuruId: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-lg outline-none font-semibold text-slate-800"
                >
                  <option value="">-- Pilih Guru Wali Kelas --</option>
                  {teachers.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.nama} ({t.mapel})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 bg-slate-100 text-slate-700 rounded-lg font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg font-semibold shadow-xs"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

