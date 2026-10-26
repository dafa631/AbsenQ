import React, { useState } from 'react';
import { 
  FileCheck2, 
  Search, 
  Filter, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Paperclip, 
  Calendar, 
  MessageSquare,
  AlertCircle,
  Eye,
  X,
  FileText,
  Download
} from 'lucide-react';

export default function PengajuanIzin({ 
  pengajuanList, 
  onApprove, 
  onReject, 
  userRole, 
  assignedClass 
}) {
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [reviewModal, setReviewModal] = useState({ open: false, item: null, action: 'approve' });
  const [catatan, setCatatan] = useState('');
  const [previewFile, setPreviewFile] = useState(null); // { name: '', url: '', type: '' }

  // Filter based on role: Wali Kelas only sees students in their assigned class
  const filteredList = pengajuanList.filter(item => {
    const matchesClass = userRole === 'walikelas' && assignedClass 
      ? item.kelas === assignedClass 
      : true;
    const matchesStatus = filterStatus === 'all' || item.status === filterStatus;
    const matchesSearch = item.nama.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.alasan.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesClass && matchesStatus && matchesSearch;
  });

  const handleOpenReview = (item, action) => {
    setReviewModal({ open: true, item, action });
    setCatatan(action === 'approve' ? 'Disetujui oleh Wali Kelas.' : 'Alasan belum memenuhi kriteria.');
  };

  const handleConfirmReview = (e) => {
    e.preventDefault();
    if (reviewModal.action === 'approve') {
      onApprove(reviewModal.item.id, catatan);
    } else {
      onReject(reviewModal.item.id, catatan);
    }
    setReviewModal({ open: false, item: null, action: 'approve' });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Review Pengajuan Izin & Sakit</h2>
            <span className="px-2 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-700 rounded-md">
              {userRole === 'walikelas' ? `Khusus Kelas ${assignedClass}` : 'Semua Kelas'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Tinjau, setujui, atau tolak surat pengajuan izin dan sakit siswa. Persetujuan otomatis memperbarui data absensi harian.
          </p>
        </div>

        {/* Status Count Legend */}
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg">
            {pengajuanList.filter(p => p.status === 'Menunggu Review').length} Menunggu Review
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari nama siswa atau alasan izin..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-xs text-slate-500 font-medium">Status:</span>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none font-semibold text-slate-700"
          >
            <option value="all">Semua Pengajuan</option>
            <option value="Menunggu Review">Menunggu Review</option>
            <option value="Disetujui">Telah Disetujui</option>
            <option value="Ditolak">Ditolak</option>
          </select>
        </div>
      </div>

      {/* List of Applications */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredList.length > 0 ? (
          filteredList.map((item) => (
            <div 
              key={item.id} 
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                {/* Header item */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full uppercase ${
                      item.tipe === 'Sakit' 
                        ? 'bg-amber-50 text-amber-700 border border-amber-200' 
                        : 'bg-sky-50 text-sky-700 border border-sky-200'
                    }`}>
                      {item.tipe}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Rombel: <strong>{item.kelas}</strong>
                    </span>
                  </div>

                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    item.status === 'Disetujui' 
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                      : item.status === 'Ditolak'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
                  }`}>
                    {item.status}
                  </span>
                </div>

                {/* Student Info */}
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{item.nama}</h3>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5 font-mono">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Periode: {item.tanggalMulai} s/d {item.tanggalSelesai}</span>
                  </div>
                </div>

                {/* Reason description */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 leading-relaxed">
                  <p className="font-semibold text-slate-500 text-[10px] uppercase mb-0.5">Alasan Permohonan:</p>
                  "{item.alasan || item.keterangan || '-'}"
                </div>

                {/* Attachment Badge */}
                {item.lampiran && (
                  <div className="flex items-center justify-between text-xs text-indigo-600 bg-indigo-50/60 px-3 py-2 rounded-xl border border-indigo-100 font-medium">
                    <div className="flex items-center gap-2 truncate">
                      <Paperclip className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Lampiran: {item.lampiran}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const fileUrl = item.fileData || item.dokumenBuktiUrl || 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=800&auto=format&fit=crop&q=80';
                        setPreviewFile({
                          name: item.lampiran,
                          url: fileUrl,
                          student: item.nama
                        });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-[11px] font-semibold transition-all shrink-0 ml-2 shadow-2xs"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Lihat Surat</span>
                    </button>
                  </div>
                )}

                {/* Decision note if already processed */}
                {item.catatanWali && (
                  <div className="text-[11px] text-slate-500 italic pt-1 border-t border-slate-100">
                    Catatan Verifikasi: "{item.catatanWali}"
                  </div>
                )}
              </div>

              {/* Action buttons if waiting */}
              {item.status === 'Menunggu Review' && (
                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    onClick={() => handleOpenReview(item, 'reject')}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold transition-all"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Tolak</span>
                  </button>
                  <button
                    onClick={() => handleOpenReview(item, 'approve')}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-all"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Setujui Pengajuan</span>
                  </button>
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="col-span-2 py-12 text-center bg-white rounded-2xl border border-slate-200 p-8 text-xs text-slate-400">
            Tidak ada pengajuan izin pada status yang dipilih.
          </div>
        )}
      </div>

      {/* Review Modal Dialog */}
      {reviewModal.open && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                {reviewModal.action === 'approve' ? 'Konfirmasi Persetujuan Izin' : 'Tolak Pengajuan Izin'}
              </h3>
              <p className="text-xs text-slate-500">
                {reviewModal.item.nama} ({reviewModal.item.kelas}) • {reviewModal.item.tipe}
              </p>
            </div>

            <form onSubmit={handleConfirmReview} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Catatan untuk Siswa & Orang Tua:
                </label>
                <textarea
                  rows={3}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                  required
                />
              </div>

              <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-xl text-[11px] text-emerald-800 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Status kehadiran di data absensi akan langsung diperbarui menjadi <strong>{reviewModal.item.tipe}</strong> dan notifikasi dikirimkan ke orang tua.</span>
              </div>

              <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewModal({ open: false, item: null, action: 'approve' })}
                  className="px-3.5 py-2 bg-slate-100 text-slate-700 rounded-lg font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 text-white rounded-lg font-semibold shadow-xs ${
                    reviewModal.action === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {reviewModal.action === 'approve' ? 'Ya, Setujui Sekarang' : 'Tolak Pengajuan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Preview Surat Langsung di Browser */}
      {previewFile && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-3xl w-full h-[85vh] border border-slate-200 shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
            {/* Header Modal Preview */}
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 truncate">
                    Surat Keterangan: {previewFile.name}
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    Pengajuan atas nama: <strong>{previewFile.student}</strong>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewFile.url}
                  download={previewFile.name}
                  className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                  title="Unduh File"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  onClick={() => setPreviewFile(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Viewer Body (Iframe/Image) */}
            <div className="flex-1 bg-slate-100 p-2 overflow-auto flex items-center justify-center">
              {previewFile.url.startsWith('data:image/') || previewFile.name.match(/\.(jpeg|jpg|png|webp|gif)$/i) || previewFile.url.startsWith('https://images.unsplash') ? (
                <img
                  src={previewFile.url}
                  alt="Surat Dokter"
                  className="max-h-full max-w-full object-contain rounded-lg shadow-md border border-slate-200 bg-white"
                />
              ) : previewFile.url.startsWith('data:application/pdf') || previewFile.name.endsWith('.pdf') ? (
                <iframe
                  src={previewFile.url}
                  title="Pratinjau PDF"
                  className="w-full h-full rounded-lg border border-slate-200 bg-white"
                />
              ) : (
                <div className="text-center p-8 bg-white rounded-xl shadow-xs border border-slate-200 space-y-3">
                  <FileText className="w-12 h-12 text-slate-400 mx-auto" />
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">{previewFile.name}</h4>
                    <p className="text-xs text-slate-500 mt-1">
                      Format dokumen ({previewFile.name.split('.').pop()?.toUpperCase()}) dapat diunduh untuk dibuka pada perangkat Anda.
                    </p>
                  </div>
                  <a
                    href={previewFile.url}
                    download={previewFile.name}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs"
                  >
                    <Download className="w-4 h-4" />
                    <span>Unduh Dokumen</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

