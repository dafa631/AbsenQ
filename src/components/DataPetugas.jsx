import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Plus, 
  Edit2, 
  Trash2, 
  UserPlus, 
  Link2, 
  Search, 
  X, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';

export default function DataPetugas({ 
  petugasList, 
  teachers, 
  onAddPetugas, 
  onUpdatePetugas, 
  onDeletePetugas 
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPetugas, setEditingPetugas] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'admin', // 'superadmin' | 'admin'
    guruId: '',
  });

  const filteredPetugas = petugasList.filter(p => 
    p.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.nama.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenAdd = () => {
    setEditingPetugas(null);
    setErrorMsg(null);
    setFormData({
      username: '',
      email: '',
      password: '',
      role: 'admin',
      guruId: '',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (p) => {
    setEditingPetugas(p);
    setErrorMsg(null);
    setFormData({
      username: p.username,
      email: p.email,
      password: p.password || '',
      role: p.role,
      guruId: p.guruId || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg(null);

    // Rule: Satu akun petugas hanya bisa dihubungkan ke satu data guru
    if (formData.guruId) {
      const alreadyLinked = petugasList.find(
        p => p.guruId === formData.guruId && (!editingPetugas || p.id !== editingPetugas.id)
      );
      if (alreadyLinked) {
        setErrorMsg(`Guru ini sudah ditautkan ke akun lain (@${alreadyLinked.username}). Satu guru hanya dapat ditautkan ke satu akun.`);
        return;
      }
    }

    const selectedGuru = teachers.find(t => t.id === formData.guruId);
    const namaUser = selectedGuru ? selectedGuru.nama : (formData.username.toUpperCase());

    if (editingPetugas) {
      onUpdatePetugas({
        ...editingPetugas,
        username: formData.username.trim(),
        email: formData.email.trim(),
        password: formData.password || editingPetugas.password,
        role: formData.role,
        guruId: formData.guruId || null,
        nama: namaUser,
      });
    } else {
      onAddPetugas({
        id: `USR-${Date.now().toString().slice(-4)}`,
        username: formData.username.trim(),
        email: formData.email.trim(),
        password: formData.password || 'password123',
        role: formData.role,
        guruId: formData.guruId || null,
        nama: namaUser,
        statusAktif: true,
      });
    }
    setModalOpen(false);
  };

  const getGuruDetails = (guruId) => {
    if (!guruId) return null;
    return teachers.find(t => t.id === guruId);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Manajemen Akun Petugas</h2>
            <span className="px-2 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-700 rounded-md">
              {filteredPetugas.length} Akun
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Buat akun petugas dan tautkan ke data guru untuk mengaktifkan akses otomatis Wali Kelas.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-all"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Tambah Petugas</span>
        </button>
      </div>

      {/* Search */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari username, email, atau nama..."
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
                <th className="py-2.5 px-4">Pengguna / Username</th>
                <th className="py-2.5 px-3">Email Akun</th>
                <th className="py-2.5 px-3">Role Sistem</th>
                <th className="py-2.5 px-3">Tautan ke Data Guru</th>
                <th className="py-2.5 px-3">Hak Akses Wali Kelas</th>
                <th className="py-2.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPetugas.map((u) => {
                const guru = getGuruDetails(u.guruId);
                const isSuper = u.role === 'superadmin';
                return (
                  <tr key={u.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">@{u.username}</div>
                      <div className="text-[11px] text-slate-500">{u.nama}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600">
                      {u.email}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        isSuper 
                          ? 'bg-purple-50 text-purple-700 border-purple-200' 
                          : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      }`}>
                        {isSuper ? 'Superadmin' : 'Admin (Petugas)'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      {guru ? (
                        <div className="flex items-center gap-1.5">
                          <Link2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="font-semibold text-slate-800">{guru.nama}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">Tidak ditautkan</span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      {isSuper ? (
                        <span className="text-xs font-semibold text-purple-700">Akses Penuh Seluruh Fitur</span>
                      ) : guru && guru.waliKelas ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Wali Kelas ({guru.waliKelas})</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">Petugas Biasa (Bukan Wali Kelas)</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleOpenEdit(u)}
                          className="px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-md"
                        >
                          Edit
                        </button>
                        {!isSuper && (
                          <button
                            onClick={() => onDeletePetugas(u.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md"
                            title="Hapus Akun"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TAMBAH / EDIT PETUGAS */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {editingPetugas ? 'Edit Akun Petugas' : 'Tambah Akun Petugas Baru'}
                </h3>
                <p className="text-xs text-slate-500">Kelola akun dan tautkan ke guru untuk deteksi Wali Kelas.</p>
              </div>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="m-4 mb-0 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Username</label>
                  <input
                    type="text"
                    required
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    placeholder="misal: mulyadi"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-mono focus:bg-white"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Role Akun</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-semibold text-slate-800"
                  >
                    <option value="admin">Admin (Petugas / Wali Kelas)</option>
                    <option value="superadmin">Superadmin</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Alamat Email</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="mulyadi@sman1teladan.sch.id"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Password {editingPetugas && '(Kosongkan jika tidak diubah)'}
                </label>
                <input
                  type="password"
                  required={!editingPetugas}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white"
                />
              </div>

              {/* DROPDOWN HUBUNGKAN KE GURU */}
              <div className="p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-xl space-y-1.5">
                <label className="font-bold text-emerald-950 block">
                  Hubungkan ke Guru:
                </label>
                <p className="text-[11px] text-emerald-800 leading-relaxed mb-2">
                  Pilih guru yang memiliki akun ini. Jika guru tersebut ditugaskan menjadi wali kelas di Data Kelas, sistem otomatis membuka <strong>Dashboard Wali Kelas</strong>.
                </p>
                <select
                  value={formData.guruId}
                  onChange={(e) => setFormData({ ...formData, guruId: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg outline-none font-semibold text-slate-800"
                >
                  <option value="">-- Tidak Dihubungkan ke Guru --</option>
                  {teachers.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.nama} {t.waliKelas ? `(Wali Kelas ${t.waliKelas})` : '(Guru Matpel)'}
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
                  {editingPetugas ? 'Update Petugas' : 'Simpan Petugas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

