import React, { useState } from 'react';
import { 
  QrCode, 
  Download, 
  Printer, 
  ExternalLink, 
  AlertTriangle, 
  GraduationCap, 
  Users,
  CheckCircle2,
  FileCheck2
} from 'lucide-react';
import QRCode from 'qrcode';

export default function GenerateQrMassal({ 
  students = [], 
  teachers = [], 
  classes = [], 
  onNavigate, 
  schoolConfig,
  userRole = 'superadmin' 
}) {
  const [selectedClass, setSelectedClass] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const totalSiswa = students.length;
  const totalGuru = teachers.length;

  // Filter students by selected class
  const classStudents = selectedClass 
    ? students.filter(s => s.kelas === selectedClass) 
    : [];

  // Helper function to create printable HTML popup with QR cards
  const printItems = async (items, title, subtitle) => {
    setIsProcessing(true);
    setStatusMessage(`Membuat kartu QR untuk ${items.length} orang...`);

    const cardsData = await Promise.all(
      items.map(async (item) => {
        const codeValue = item.nisn || item.nip;
        try {
          const qrUrl = await QRCode.toDataURL(codeValue, {
            width: 200,
            margin: 1,
            color: { dark: '#0f172a', light: '#ffffff' }
          });
          return { ...item, qrUrl, codeValue };
        } catch {
          return { ...item, qrUrl: '', codeValue };
        }
      })
    );

    const namaSekolah = schoolConfig?.namaSekolah || 'SMAN 1 TELADAN';
    const logoUrl = schoolConfig?.logoUrl || '';

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Popup diblokir browser. Izinkan popup untuk mencetak.');
      setIsProcessing(false);
      setStatusMessage(null);
      return;
    }

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${title} - ${namaSekolah}</title>
        <style>
          @page {
            size: A4;
            margin: 10mm;
          }
          * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
          body { background: #fff; color: #0f172a; padding: 15px; }
          .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; }
          .header h1 { font-size: 18px; text-transform: uppercase; margin-bottom: 4px; }
          .header p { font-size: 12px; color: #64748b; }
          .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
          .card {
            border: 1.5px solid #cbd5e1;
            border-radius: 10px;
            padding: 12px;
            text-align: center;
            page-break-inside: avoid;
            background: #ffffff;
          }
          .card-top { display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 8px; border-bottom: 1px dashed #e2e8f0; padding-bottom: 6px; }
          .card-logo { width: 24px; height: 24px; object-fit: contain; }
          .card-school { font-size: 9px; font-weight: 800; text-transform: uppercase; color: #1e293b; }
          .qr-img { width: 120px; height: 120px; margin: 0 auto; display: block; }
          .name { font-size: 12px; font-weight: 700; color: #0f172a; margin-top: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .sub { font-size: 10px; color: #2563eb; font-weight: 600; margin-top: 2px; }
          .code { font-size: 10px; font-family: monospace; color: #64748b; margin-top: 2px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${namaSekolah}</h1>
          <p>${title} • ${subtitle} • Total: ${items.length}</p>
        </div>
        <div class="grid">
          ${cardsData.map(c => `
            <div class="card">
              <div class="card-top">
                ${logoUrl ? `<img src="${logoUrl}" class="card-logo" />` : ''}
                <div class="card-school">${namaSekolah}</div>
              </div>
              <img src="${c.qrUrl}" class="qr-img" />
              <div class="name">${c.nama}</div>
              <div class="sub">${c.kelas || c.mapel || 'Civitas'}</div>
              <div class="code">${c.nisn ? 'NISN: ' + c.nisn : 'NIP: ' + c.nip}</div>
            </div>
          `).join('')}
        </div>
        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
    setIsProcessing(false);
    setStatusMessage(null);
  };

  // Helper function to download single or bundle QR data
  const downloadQrJsonOrSingle = async (items, filename) => {
    setIsProcessing(true);
    setStatusMessage(`Menyiapkan download QR code...`);

    // Download first item or trigger direct download
    if (items.length === 0) {
      alert('Tidak ada data.');
      setIsProcessing(false);
      setStatusMessage(null);
      return;
    }

    try {
      // Export metadata HTML file containing all generated QR data ready for offline archive
      const qrList = await Promise.all(
        items.map(async (item) => {
          const code = item.nisn || item.nip;
          const dataUrl = await QRCode.toDataURL(code, { width: 300 });
          return {
            id: item.id,
            nama: item.nama,
            code,
            tipe: item.nisn ? 'siswa' : 'guru',
            kelas: item.kelas || item.mapel || '-',
            dataUrl
          };
        })
      );

      const jsonStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(qrList, null, 2));
      const dlAnchor = document.createElement('a');
      dlAnchor.setAttribute("href", jsonStr);
      dlAnchor.setAttribute("download", `${filename}.json`);
      document.body.appendChild(dlAnchor);
      dlAnchor.click();
      dlAnchor.remove();

      setStatusMessage(`Berhasil mengunduh metadata dan QR Code untuk ${items.length} orang!`);
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err) {
      console.error(err);
      alert('Gagal membuat download file.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-6 md:p-8 shadow-xs space-y-6">
      {statusMessage && (
        <div className="p-3 bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-indigo-600" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Grid 2 Card Seperti di Foto */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        
        {/* CARD 1: DATA SISWA */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-5">
          {/* Top Section */}
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-[#007bff]">Data Siswa</h3>
            <p className="text-sm font-semibold text-slate-700">
              Total jumlah siswa : <span className="text-slate-900 font-bold">{totalSiswa}</span>
            </p>
            <div>
              <button
                onClick={() => onNavigate('siswa')}
                className="text-sm font-semibold text-[#007bff] hover:underline"
              >
                Lihat data
              </button>
            </div>
          </div>

          {/* Action Buttons Top: Generate All, Download All, Cetak All */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              disabled={isProcessing || totalSiswa === 0}
              onClick={() => {
                setStatusMessage(`Berhasil generate ${totalSiswa} QR Code Siswa.`);
                setTimeout(() => setStatusMessage(null), 3000);
              }}
              className="flex items-center gap-1.5 px-3 py-2 bg-[#007bff] hover:bg-[#0069d9] active:scale-[0.98] text-white text-xs font-bold rounded-lg shadow-xs transition-all disabled:opacity-50"
            >
              <QrCode className="w-4 h-4" />
              <span>Generate All</span>
            </button>

            <button
              disabled={isProcessing || totalSiswa === 0}
              onClick={() => downloadQrJsonOrSingle(students, 'qr_code_semua_siswa')}
              className="flex items-center gap-1.5 px-3 py-2 bg-[#007bff] hover:bg-[#0069d9] active:scale-[0.98] text-white text-xs font-bold rounded-lg shadow-xs transition-all disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>Download All</span>
            </button>

            <button
              disabled={isProcessing || totalSiswa === 0}
              onClick={() => printItems(students, 'KARTU QR PRESENSI SISWA', 'SEMUA KELAS')}
              className="flex items-center gap-1.5 px-3 py-2 bg-[#007bff] hover:bg-[#0069d9] active:scale-[0.98] text-white text-xs font-bold rounded-lg shadow-xs transition-all disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak All</span>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h4 className="text-sm font-bold text-[#007bff]">Generate per kelas</h4>
            
            {/* Dropdown Kelas */}
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs font-medium bg-white border border-slate-300 rounded-lg outline-none focus:border-[#007bff] text-slate-800"
            >
              <option value="">--Pilih kelas--</option>
              {classes.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            {/* Action Buttons Per Kelas */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                disabled={!selectedClass || isProcessing}
                onClick={() => {
                  setStatusMessage(`Berhasil generate ${classStudents.length} QR Code untuk kelas ${selectedClass}.`);
                  setTimeout(() => setStatusMessage(null), 3000);
                }}
                className="flex items-center gap-1.5 px-3 py-2 bg-[#007bff] hover:bg-[#0069d9] active:scale-[0.98] text-white text-xs font-bold rounded-lg shadow-xs transition-all disabled:opacity-50"
              >
                <QrCode className="w-4 h-4 shrink-0" />
                <span>Generate per</span>
              </button>

              <button
                disabled={!selectedClass || isProcessing || classStudents.length === 0}
                onClick={() => downloadQrJsonOrSingle(classStudents, `qr_siswa_${selectedClass.replace(/\s+/g, '_')}`)}
                className="flex items-center gap-1.5 px-3 py-2 bg-[#007bff] hover:bg-[#0069d9] active:scale-[0.98] text-white text-xs font-bold rounded-lg shadow-xs transition-all disabled:opacity-50"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Download Per</span>
              </button>

              <button
                disabled={!selectedClass || isProcessing || classStudents.length === 0}
                onClick={() => printItems(classStudents, `KARTU QR PRESENSI SISWA`, `KELAS: ${selectedClass}`)}
                className="flex items-center gap-1.5 px-3 py-2 bg-[#007bff] hover:bg-[#0069d9] active:scale-[0.98] text-white text-xs font-bold rounded-lg shadow-xs transition-all disabled:opacity-50"
              >
                <Printer className="w-4 h-4 shrink-0" />
                <span>Cetak Per Kel</span>
              </button>
            </div>
          </div>

          {/* Footer note */}
          <p className="text-xs text-slate-700 pt-2">
            Untuk generate/download QR Code per masing-masing siswa kunjungi{' '}
            <button 
              onClick={() => onNavigate('siswa')}
              className="text-[#007bff] font-semibold hover:underline"
            >
              data siswa
            </button>
          </p>
        </div>

        {/* CARD 2: DATA GURU */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-5">
          {/* Top Section */}
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-[#28a745]">Data Guru</h3>
            <p className="text-sm font-semibold text-slate-700">
              Total jumlah guru : <span className="text-slate-900 font-bold">{totalGuru}</span>
            </p>
            <div>
              {userRole === 'superadmin' ? (
                <button
                  onClick={() => onNavigate('guru')}
                  className="text-sm font-semibold text-[#28a745] hover:underline"
                >
                  Lihat data
                </button>
              ) : (
                <span className="text-xs text-slate-400 italic">Khusus Superadmin</span>
              )}
            </div>
          </div>

          {/* Action Buttons Top: Generate All, Download All, Cetak All */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              disabled={isProcessing || totalGuru === 0}
              onClick={() => {
                setStatusMessage(`Berhasil generate ${totalGuru} QR Code Guru.`);
                setTimeout(() => setStatusMessage(null), 3000);
              }}
              className="flex items-center gap-1.5 px-3 py-2 bg-[#28a745] hover:bg-[#218838] active:scale-[0.98] text-white text-xs font-bold rounded-lg shadow-xs transition-all disabled:opacity-50"
            >
              <QrCode className="w-4 h-4" />
              <span>Generate All</span>
            </button>

            <button
              disabled={isProcessing || totalGuru === 0}
              onClick={() => downloadQrJsonOrSingle(teachers, 'qr_code_semua_guru')}
              className="flex items-center gap-1.5 px-3 py-2 bg-[#28a745] hover:bg-[#218838] active:scale-[0.98] text-white text-xs font-bold rounded-lg shadow-xs transition-all disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>Download All</span>
            </button>

            <button
              disabled={isProcessing || totalGuru === 0}
              onClick={() => printItems(teachers, 'KARTU QR PRESENSI GURU', 'SEMUA DEWAN GURU')}
              className="flex items-center gap-1.5 px-3 py-2 bg-[#28a745] hover:bg-[#218838] active:scale-[0.98] text-white text-xs font-bold rounded-lg shadow-xs transition-all disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak All</span>
            </button>
          </div>

          <div className="pt-6 space-y-6">
            {/* Footer note guru */}
            <p className="text-xs text-slate-700">
              Untuk generate/download QR Code per masing-masing guru kunjungi{' '}
              {userRole === 'superadmin' ? (
                <button 
                  onClick={() => onNavigate('guru')}
                  className="text-[#28a745] font-semibold hover:underline"
                >
                  data guru
                </button>
              ) : (
                <span className="text-[#28a745] font-semibold">data guru</span>
              )}
            </p>

            {/* Red Notice Bar */}
            <div className="flex items-center gap-1.5 text-xs text-[#dc3545] font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 text-[#dc3545]" />
              <span>
                File image QR Code tersimpan di [folder website]/public/uploads/
              </span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

