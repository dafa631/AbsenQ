import React, { useState } from 'react';
import { X, CheckCircle2, AlertCircle, MessageSquare } from 'lucide-react';

export default function KoreksiStatusModal({ 
  attendanceItem, 
  onSave, 
  onClose 
}) {
  const [status, setStatus] = useState(attendanceItem.status || 'Hadir');
  const [keterangan, setKeterangan] = useState(attendanceItem.keterangan || '');
  const [sendWa, setSendWa] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...attendanceItem,
      status,
      keterangan,
      waTerkirim: sendWa,
      metode: 'Manual (Koreksi Admin)'
    });
    onClose();
  };

  const statusOptions = [
    { value: 'Hadir', label: 'Hadir', desc: 'Siswa masuk dan mengikuti KBM', color: 'border-emerald-500 bg-emerald-50 text-emerald-800' },
    { value: 'Sakit', label: 'Sakit (S)', desc: 'Dengan surat dokter/keterangan', color: 'border-amber-500 bg-amber-50 text-amber-800' },
    { value: 'Izin', label: 'Izin (I)', desc: 'Ada konfirmasi tertulis orang tua', color: 'border-sky-500 bg-sky-50 text-sky-800' },
    { value: 'Dispensasi', label: 'Dispensasi (D)', desc: 'Mewakili lomba/kegiatan sekolah', color: 'border-purple-500 bg-purple-50 text-purple-800' },
    { value: 'Alfa', label: 'Alfa (A)', desc: 'Tanpa konfirmasi sama sekali', color: 'border-rose-500 bg-rose-50 text-rose-800' },
  ];

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Ubah / Koreksi Status Kehadiran</h3>
            <p className="text-xs text-slate-500">{attendanceItem.nama} ({attendanceItem.kelas})</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-2">Pilih Status Baru:</label>
            <div className="grid grid-cols-1 gap-2">
              {statusOptions.map((opt) => (
                <button
                  type="button"
                  key={opt.value}
                  onClick={() => setStatus(opt.value)}
                  className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                    status === opt.value
                      ? `${opt.color} font-semibold ring-2 ring-indigo-500/20`
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div>
                    <div className="font-bold">{opt.label}</div>
                    <div className="text-[11px] opacity-80">{opt.desc}</div>
                  </div>
                  {status === opt.value && <CheckCircle2 className="w-4 h-4" />}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Catatan / Alasan Koreksi:</label>
            <textarea
              rows={2}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Contoh: Surat sakit terlampir dari Puskesmas"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-slate-500" />
              <div>
                <span className="font-semibold text-slate-800 block">Kirim Update WhatsApp</span>
                <span className="text-[10px] text-slate-500">Kirim pemberitahuan perubahan status ke orang tua</span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={sendWa}
              onChange={(e) => setSendWa(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
            />
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold shadow-xs"
            >
              Perbarui Status
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

