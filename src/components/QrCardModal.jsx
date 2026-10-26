import React, { useEffect, useState } from 'react';
import { X, Printer, Download, QrCode, School, Check, Shield } from 'lucide-react';
import QRCode from 'qrcode';

export default function QrCardModal({ person, role, onClose, schoolConfig }) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const isStudent = role === 'siswa';
  const codeValue = isStudent ? person.nisn : person.nip;

  useEffect(() => {
    if (codeValue) {
      QRCode.toDataURL(codeValue, {
        width: 200,
        margin: 1,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      }).then(url => {
        setQrDataUrl(url);
      }).catch(err => {
        console.error(err);
      });
    }
  }, [codeValue]);

  const handlePrint = () => {
    window.print();
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(codeValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-sm w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-indigo-600" />
            <h3 className="text-xs font-bold text-slate-900">
              Kartu ID & QR Presensi
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* PRINTABLE CARD AREA */}
        <div className="p-6 bg-slate-50 flex flex-col items-center justify-center">
          <div 
            id="printable-id-card"
            className="w-full max-w-[300px] bg-white rounded-2xl border-2 border-slate-300 p-5 shadow-md card-print text-center relative overflow-hidden"
          >
            {/* Top decorative stripe */}
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-indigo-600 via-indigo-500 to-emerald-500"></div>

            {/* School Header */}
            <div className="flex items-center justify-center gap-2 mb-3 mt-1">
              <div className="w-6 h-6 rounded-md bg-indigo-600 text-white flex items-center justify-center overflow-hidden p-0.5">
                {schoolConfig?.logoUrl ? (
                  <img src={schoolConfig.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                ) : (
                  <School className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="text-left">
                <div className="text-[11px] font-extrabold text-slate-900 leading-tight uppercase">
                  {schoolConfig?.namaSekolah || 'SMAN 1 TELADAN'}
                </div>
                <div className="text-[9px] text-slate-400 font-medium">KARTU PRESENSI DIGITAL</div>
              </div>
            </div>

            {/* Identity Info */}
            <div className="mx-auto w-12 h-12 mb-2 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-base">
              {person.nama?.charAt(0) || 'S'}
            </div>

            <h4 className="text-sm font-bold text-slate-900 leading-tight">
              {person.nama}
            </h4>
            <p className="text-[11px] font-medium text-indigo-600 mt-0.5">
              {isStudent ? person.kelas : person.mapel}
            </p>
            <p className="text-[10px] font-mono text-slate-500 mt-0.5">
              {isStudent ? `NISN: ${person.nisn}` : `NIP: ${person.nip}`}
            </p>

            {/* Generated QR Code */}
            <div className="my-3 p-2 bg-white rounded-xl border border-slate-200 inline-block shadow-2xs">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="QR Code" className="w-32 h-32 mx-auto" />
              ) : (
                <div className="w-32 h-32 bg-slate-100 animate-pulse rounded-lg"></div>
              )}
            </div>

            <div className="text-[10px] font-mono text-slate-400">
              UID RFID: {person.rfidTag || 'TIDAK AKTIF'}
            </div>
            <div className="mt-2 pt-2 border-t border-slate-100 text-[8px] text-slate-400">
              Tempelkan kartu ini pada scanner gerbang sekolah saat datang dan pulang.
            </div>
          </div>
        </div>

        {/* Modal Action Footer */}
        <div className="p-4 border-t border-slate-100 bg-white flex items-center justify-between no-print text-xs">
          <button
            onClick={handleCopyCode}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-all"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <QrCode className="w-3.5 h-3.5" />}
            <span>{copied ? 'Tersalin!' : 'Salin Kode'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Kartu</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

