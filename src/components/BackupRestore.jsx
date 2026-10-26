import React, { useState, useRef } from 'react';
import { 
  Database, 
  Download, 
  Upload, 
  RotateCcw, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  Clock, 
  FileJson, 
  HardDriveDownload,
  HardDriveUpload,
  Layers,
  Sparkles
} from 'lucide-react';

export default function BackupRestore({ 
  onBackup, 
  onRestore, 
  onResetFactory, 
  stats = {}, 
  schoolConfig 
}) {
  const fileInputRef = useRef(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const handleDownloadBackup = () => {
    setIsProcessing(true);
    try {
      const backupData = onBackup();
      const dateStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const filename = `backup_presensiq_${dateStr}.json`;
      
      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setStatusMessage({
        type: 'success',
        text: `Cadangan data berhasil diunduh (${filename}). Simpan file ini di tempat yang aman.`
      });
    } catch (err) {
      console.error(err);
      setStatusMessage({
        type: 'error',
        text: 'Gagal membuat file backup data.'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.json')) {
      alert('Harap unggah file cadangan berekstensi .json');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        
        // Verifikasi struktur data minimum
        if (!parsed.presensi_school_config && !parsed.presensi_students && !parsed.presensi_attendance) {
          throw new Error('Format file cadangan tidak valid.');
        }

        const confirmRestore = window.confirm(
          `Apakah Anda yakin ingin memulihkan (restore) data dari file "${file.name}"?\nSemua data presensi, siswa, guru, dan pengaturan akan ditimpa dengan data cadangan ini.`
        );

        if (confirmRestore) {
          setIsProcessing(true);
          const success = onRestore(parsed);
          if (success) {
            setStatusMessage({
              type: 'success',
              text: 'Data sistem berhasil dipulihkan (restore) sepenuhnya!'
            });
          }
        }
      } catch (err) {
        console.error(err);
        setStatusMessage({
          type: 'error',
          text: 'Gagal memulihkan data: File rusak atau format tidak kompatibel.'
        });
      } finally {
        setIsProcessing(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmReset = () => {
    onResetFactory();
    setResetConfirmOpen(false);
    setStatusMessage({
      type: 'success',
      text: 'Sistem berhasil direset ke pengaturan awal (pabrik)!'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Backup & Restore Basis Data</h2>
            <span className="px-2 py-0.5 text-[10px] font-semibold bg-indigo-50 text-indigo-700 rounded-md border border-indigo-100">
              Superadmin Only
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Cadangkan semua basis data sekolah (siswa, guru, presensi, pengaturan, izin) ke file JSON offline atau pulihkan kembali kapan saja.
          </p>
        </div>
      </div>

      {statusMessage && (
        <div className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-200 ${
          statusMessage.type === 'success' 
            ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' 
            : 'bg-rose-50 border border-rose-200 text-rose-800'
        }`}>
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Ringkasan Data Saat Ini */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
          <p className="text-[11px] font-medium text-slate-500">Total Siswa</p>
          <p className="text-lg font-bold text-slate-900 mt-1">{stats.totalSiswa || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
          <p className="text-[11px] font-medium text-slate-500">Total Guru</p>
          <p className="text-lg font-bold text-slate-900 mt-1">{stats.totalGuru || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
          <p className="text-[11px] font-medium text-slate-500">Riwayat Presensi</p>
          <p className="text-lg font-bold text-slate-900 mt-1">{stats.totalPresensi || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
          <p className="text-[11px] font-medium text-slate-500">Pengajuan Izin</p>
          <p className="text-lg font-bold text-slate-900 mt-1">{stats.totalIzin || 0}</p>
        </div>
      </div>

      {/* Grid Utama 2 Kartu: Backup & Restore */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        
        {/* KARTU 1: CADANGKAN DATA (BACKUP) */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center border border-sky-100">
              <HardDriveDownload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Cadangkan Data (Backup)</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Unduh seluruh data aplikasi ke dalam format JSON. File ini memuat data siswa, dewan guru, kelas rombel, akun petugas, konfigurasi WhatsApp, jadwal libur, dan seluruh rekam jejak presensi.
              </p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] text-slate-600 space-y-1 font-mono">
              <p>• Data Siswa & Wali Murid</p>
              <p>• Data Guru & Akun Piket</p>
              <p>• Log Presensi & Rekap Bulanan</p>
              <p>• Surat Izin & Bukti Lampiran</p>
              <p>• Pengaturan Jam Masuk & Hari Kerja</p>
            </div>
          </div>

          <button
            onClick={handleDownloadBackup}
            disabled={isProcessing}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#007bff] hover:bg-[#0069d9] active:scale-[0.99] text-white rounded-xl text-xs font-bold shadow-xs transition-all disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{isProcessing ? 'Memproses...' : 'Unduh Cadangan Basis Data (.JSON)'}</span>
          </button>
        </div>

        {/* KARTU 2: PULIHKAN DATA (RESTORE) */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
              <HardDriveUpload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Pulihkan Data (Restore)</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Unggah file cadangan JSON yang sebelumnya diunduh untuk mengembalikan kondisi sistem ke titik waktu cadangan tersebut dibuat.
              </p>
            </div>

            <div className="p-3 bg-amber-50/70 border border-amber-200/70 rounded-xl flex items-start gap-2 text-amber-800 text-[11px]">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p>
                <strong>Perhatian:</strong> Proses restore akan menimpa seluruh data yang tersimpan saat ini dengan data dari file cadangan.
              </p>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept=".json"
              className="hidden"
            />
          </div>

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessing}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#28a745] hover:bg-[#218838] active:scale-[0.99] text-white rounded-xl text-xs font-bold shadow-xs transition-all disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            <span>Pilih File Cadangan & Restore (.JSON)</span>
          </button>
        </div>

      </div>

      {/* KARTU 3: RESET KE PENGATURAN AWAL (DANGER ZONE) */}
      <div className="bg-white rounded-2xl border border-rose-200 p-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <h4 className="text-sm font-bold text-slate-900">Reset Sistem ke Data Awal (Factory Reset)</h4>
          </div>
          <p className="text-xs text-slate-500">
            Mengembalikan seluruh data akun, kelas, siswa, guru, dan konfigurasi ke pengaturan default demo.
          </p>
        </div>

        <button
          onClick={() => setResetConfirmOpen(true)}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-all shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset ke Data Demo</span>
        </button>
      </div>

      {/* Modal Konfirmasi Reset Pabrik */}
      {resetConfirmOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full border border-slate-200 shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-sm font-bold text-slate-900">Konfirmasi Reset Data</h3>
              <p className="text-xs text-slate-500">
                Tindakan ini akan mengosongkan perubahan terbaru dan mengembalikan data ke kondisi bawaan. Tindakan ini tidak dapat dibatalkan jika Anda belum membuat cadangan (backup).
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setResetConfirmOpen(false)}
                className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmReset}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs"
              >
                Ya, Reset Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

