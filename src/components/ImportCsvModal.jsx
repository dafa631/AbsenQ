import React, { useState } from 'react';
import { X, Upload, FileText, CheckCircle2, AlertCircle, Download } from 'lucide-react';

export default function ImportCsvModal({ onImportSuccess, onClose }) {
  const [parsedRows, setParsedRows] = useState([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState(null);

  const sampleCsvContent = `nisn,nama,kelas,gender,phoneOrtu,rfidTag
0067823430,Reza Aditya Pratama,XII MIPA 1,L,628123998811,E2806894000088
0067823431,Salma Khairunnisa,XII MIPA 1,P,628123998822,E2806894000089
0067823432,Taufik Hidayat,XII MIPA 2,L,628123998833,E2806894000090`;

  const handleDownloadTemplate = () => {
    const blob = new Blob([sampleCsvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'template_siswa_presensi.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setFileName(file.name);
    setError(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const text = evt.target.result;
        const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
        if (lines.length < 2) {
          setError("File CSV tidak berisi data atau format tidak valid.");
          return;
        }

        const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
        const data = [];

        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map(c => c.trim());
          if (cols.length >= 4) {
            data.push({
              id: `STD-IMP-${Date.now().toString().slice(-4)}-${i}`,
              nisn: cols[0] || `006782${Math.floor(1000 + Math.random() * 9000)}`,
              nama: cols[1] || 'Siswa Baru',
              kelas: cols[2] || 'XII MIPA 1',
              gender: cols[3] || 'L',
              phoneOrtu: cols[4] || '628120000000',
              rfidTag: cols[5] || `E28068940000${Math.floor(10 + Math.random() * 89)}`,
              foto: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
              statusAktif: true,
            });
          }
        }

        setParsedRows(data);
      } catch (err) {
        setError("Gagal memproses file CSV.");
      }
    };
    reader.readAsText(file);
  };

  const handleApplyImport = () => {
    if (parsedRows.length === 0) return;
    onImportSuccess(parsedRows);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Import Data Siswa Massal (CSV)</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {/* Template Info & Download */}
          <div className="p-3 bg-indigo-50/60 border border-indigo-200/80 rounded-xl flex items-center justify-between">
            <div>
              <span className="font-bold text-indigo-900 block">Belum punya format file?</span>
              <span className="text-[11px] text-indigo-700">Gunakan template resmi untuk menghindari error format.</span>
            </div>
            <button
              onClick={handleDownloadTemplate}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-indigo-700 border border-indigo-200 rounded-lg font-semibold hover:bg-indigo-50 shadow-2xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh Template</span>
            </button>
          </div>

          {/* Upload Dropzone */}
          <label className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer bg-slate-50 hover:bg-indigo-50/20 transition-all">
            <Upload className="w-8 h-8 text-slate-400 mb-2" />
            <span className="font-semibold text-slate-700">Pilih atau seret file CSV ke sini</span>
            <span className="text-[11px] text-slate-400 mt-0.5">Mendukung format .csv (Comma Separated Values)</span>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          {fileName && (
            <div className="flex items-center justify-between p-2.5 bg-slate-100 rounded-lg text-slate-700">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-600" />
                <span className="font-semibold">{fileName}</span>
              </div>
              <span className="text-[11px] text-emerald-600 font-bold">{parsedRows.length} data ditemukan</span>
            </div>
          )}

          {error && (
            <div className="p-3 bg-rose-50 text-rose-700 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              <span>{error}</span>
            </div>
          )}

          {/* Preview rows */}
          {parsedRows.length > 0 && (
            <div className="space-y-1.5">
              <span className="font-semibold text-slate-600 text-[11px]">Preview 3 Data Teratas:</span>
              <div className="max-h-32 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 text-[11px]">
                {parsedRows.slice(0, 3).map((r, i) => (
                  <div key={i} className="p-2 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-800">{r.nama}</span> ({r.kelas})
                    </div>
                    <span className="font-mono text-slate-500">{r.nisn}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold"
            >
              Batal
            </button>
            <button
              disabled={parsedRows.length === 0}
              onClick={handleApplyImport}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-lg font-semibold shadow-xs"
            >
              Simpan {parsedRows.length} Siswa
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

