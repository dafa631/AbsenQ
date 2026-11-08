import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, 
  QrCode, 
  CreditCard, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  Clock, 
  MessageSquare, 
  Volume2, 
  VolumeX, 
  UserCheck, 
  Sparkles,
  Maximize2,
  RefreshCw,
  X
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import confetti from '../utils/confetti';
import { playSuccessSound, playErrorSound } from '../utils/audio';

export default function KioskScanner({ 
  students, 
  teachers, 
  onRecordAttendance, 
  waConfig,
  onClose,
  schoolConfig
}) {
  const [scanType, setScanType] = useState('masuk'); // 'masuk' | 'pulang'
  const [inputMode, setInputMode] = useState('camera'); // 'camera' | 'rfid' | 'quick'
  const [manualCode, setManualCode] = useState('');
  const [rfidCode, setRfidCode] = useState('');
  const [lastResult, setLastResult] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [recentScans, setRecentScans] = useState([]);

  const html5QrCodeRef = useRef(null);
  const scannerContainerId = 'qr-reader-container';

  // Handle camera scanner lifecycle
  useEffect(() => {
    let qrInstance = null;

    if (inputMode === 'camera') {
      const startScanner = async () => {
        try {
          setCameraError(null);
          // Wait for DOM
          setTimeout(async () => {
            const el = document.getElementById(scannerContainerId);
            if (!el) return;

            qrInstance = new Html5Qrcode(scannerContainerId);
            html5QrCodeRef.current = qrInstance;

            await qrInstance.start(
              { facingMode: 'environment' },
              {
                fps: 10,
                qrbox: { width: 250, height: 250 },
                aspectRatio: 1.0,
              },
              (decodedText) => {
                handleScanCode(decodedText, 'QR Code');
              },
              (errorMessage) => {
                // Ignore silent scan frames
              }
            );
            setCameraActive(true);
          }, 200);
        } catch (err) {
          console.warn("Camera start failed, activating fallback:", err);
          setCameraError("Kamera tidak dapat diakses atau izin ditolak. Anda dapat menggunakan mode Barcode Gun atau Demo Cepat di bawah.");
          setCameraActive(false);
        }
      };

      startScanner();
    }

    return () => {
      if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
        html5QrCodeRef.current.stop().catch(e => console.log(e));
      }
    };
  }, [inputMode]);

  const handleScanCode = (code, method = 'QR Code') => {
    const cleanCode = code.trim();
    if (!cleanCode) return;

    // Look up student or teacher
    const student = students.find(s => s.nisn === cleanCode || s.rfidTag === cleanCode || s.id === cleanCode);
    const teacher = !student ? teachers.find(t => t.nip === cleanCode || t.rfidTag === cleanCode || t.id === cleanCode) : null;

    const person = student || teacher;
    const isStudent = !!student;

    if (!person) {
      if (soundEnabled) playErrorSound();
      setLastResult({
        success: false,
        message: `ID / Kode [${cleanCode}] tidak terdaftar di database sekolah!`,
        timestamp: new Date().toLocaleTimeString('id-ID'),
      });
      return;
    }

    // Success Match!
    if (soundEnabled) playSuccessSound();
    
    // Confetti effect
    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#10B981', '#6366F1', '#3B82F6']
      });
    } catch (e) {}

    const now = new Date();
    const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    let isLate = false;
    if (schoolConfig?.toleransiKeterlambatan) {
      const [tolHour, tolMin] = schoolConfig.toleransiKeterlambatan.split(':').map(Number);
      isLate = now.getHours() > tolHour || (now.getHours() === tolHour && now.getMinutes() > tolMin);
    } else {
      isLate = now.getHours() > 7 || (now.getHours() === 7 && now.getMinutes() > 15);
    }

    const scanRecord = {
      person,
      tipe: isStudent ? 'siswa' : 'guru',
      scanType,
      metode: method,
      jam: timeStr,
      isLate: scanType === 'masuk' ? isLate : false,
      waTarget: isStudent ? person.phoneOrtu : person.phone,
      waState: (scanType === 'masuk' ? waConfig?.autoSendMasuk : waConfig?.autoSendPulang) ? 'pending' : 'off',
      waError: null,
      timestamp: timeStr,
      success: true
    };

    setLastResult(scanRecord);
    setRecentScans(prev => [scanRecord, ...prev.slice(0, 4)]);

    // Callback to persist in parent state
    const res = onRecordAttendance({
      personId: person.id,
      tipePerson: isStudent ? 'siswa' : 'guru',
      nama: person.nama,
      kelas: isStudent ? person.kelas : person.mapel,
      scanType,
      jam: timeStr,
      isLate,
      metode: method,
      phoneTarget: isStudent ? person.phoneOrtu : person.phone
    });

    if (res && res.success === false) {
      if (soundEnabled) playErrorSound();
      setLastResult({
        success: false,
        message: res.message,
        timestamp: timeStr,
        person
      });
      return;
    }

    // Perbarui panel WhatsApp saat server selesai mengirim (atau gagal).
    if (res && res.wa) {
      res.wa.then(result => {
        const patch = { waState: result.status, waError: result.error || null, waTarget: result.target || scanRecord.waTarget };
        setLastResult(prev => (prev === scanRecord ? { ...scanRecord, ...patch } : prev));
        setRecentScans(prev => prev.map(s => (s === scanRecord ? { ...scanRecord, ...patch } : s)));
      });
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    handleScanCode(manualCode, 'Barcode Scanner');
    setManualCode('');
  };

  const handleRfidSubmit = (e) => {
    e.preventDefault();
    handleScanCode(rfidCode, 'RFID Card');
    setRfidCode('');
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Kiosk Presensi Real-Time</h2>
            <span className="px-2 py-0.5 text-[10px] font-semibold bg-indigo-50 text-indigo-700 rounded-md border border-indigo-100">
              Live Station
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Pindai QR Code atau Tap Kartu RFID untuk mencatat kehadiran siswa dan guru secara instan.
          </p>
        </div>

        {/* Scan Type Mode Toggle (Masuk vs Pulang) */}
        <div className="flex items-center gap-2">
          <div className="bg-slate-100 p-1 rounded-xl flex items-center border border-slate-200">
            <button
              onClick={() => setScanType('masuk')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                scanType === 'masuk'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Presensi Masuk
            </button>
            <button
              onClick={() => setScanType('pulang')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                scanType === 'pulang'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Presensi Pulang
            </button>
          </div>

          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-lg border text-xs ${
              soundEnabled ? 'bg-slate-50 text-slate-700 border-slate-200' : 'bg-rose-50 text-rose-600 border-rose-200'
            }`}
            title={soundEnabled ? 'Suara Aktif' : 'Suara Dimatikan'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Grid: Scanner & Verification Result Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Scanner Station (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
            {/* Mode Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
              <button
                onClick={() => setInputMode('camera')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  inputMode === 'camera'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Kamera Live (Webcam)</span>
              </button>
              <button
                onClick={() => setInputMode('rfid')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  inputMode === 'rfid'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Simulasi RFID Tap</span>
              </button>
              <button
                onClick={() => setInputMode('quick')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  inputMode === 'quick'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Input / Barcode Gun</span>
              </button>
            </div>

            {/* TAB 1: CAMERA SCANNER */}
            {inputMode === 'camera' && (
              <div className="space-y-4">
                <div className="relative bg-slate-950 rounded-xl overflow-hidden min-h-[320px] flex items-center justify-center border border-slate-800">
                  <div id={scannerContainerId} className="w-full max-w-[380px]"></div>
                  
                  {cameraError && (
                    <div className="absolute inset-0 bg-slate-900/95 p-6 flex flex-col items-center justify-center text-center">
                      <AlertCircle className="w-10 h-10 text-amber-400 mb-2" />
                      <p className="text-white text-xs font-medium max-w-sm">{cameraError}</p>
                      <button
                        onClick={() => setInputMode('quick')}
                        className="mt-3 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700"
                      >
                        Beralih ke Input Demo Cepat
                      </button>
                    </div>
                  )}

                  {/* Target Overlay guide */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="w-56 h-56 border-2 border-indigo-400/60 rounded-2xl relative shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]">
                      <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg"></div>
                      <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg"></div>
                      <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg"></div>
                      <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-lg"></div>
                      <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-emerald-400/80 animate-pulse shadow-sm shadow-emerald-400"></div>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-center text-slate-500">
                  Arahkan QR Code Kartu Pelajar ke area kotak hijau di depan kamera.
                </p>
              </div>
            )}

            {/* TAB 2: RFID SIMULATOR */}
            {inputMode === 'rfid' && (
              <div className="p-6 bg-slate-50 rounded-xl border border-slate-200/80 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">Perangkat Pembaca RFID Terhubung</h3>
                    <p className="text-[11px] text-slate-500">Tempelkan kartu RFID ke reader atau ketik UID kartu.</p>
                  </div>
                </div>

                <form onSubmit={handleRfidSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={rfidCode}
                    onChange={(e) => setRfidCode(e.target.value)}
                    placeholder="Contoh Tag RFID: E2806894000040"
                    className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800"
                  >
                    Tap Kartu
                  </button>
                </form>

                {/* Quick RFID Presets for instant testing */}
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 mb-2">Simulasi Cepat Tag Siswa & Guru:</div>
                  <div className="grid grid-cols-2 gap-2">
                    {students.slice(0, 4).map(s => (
                      <button
                        key={s.id}
                        onClick={() => handleScanCode(s.rfidTag, 'RFID Simulation')}
                        className="p-2 text-left bg-white border border-slate-200 rounded-lg hover:border-indigo-400 hover:bg-indigo-50/50 transition-all text-xs"
                      >
                        <div className="font-semibold text-slate-800 truncate">{s.nama}</div>
                        <div className="text-[10px] text-slate-400 font-mono">Tag: {s.rfidTag}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: BARCODE GUN / MANUAL SEARCH */}
            {inputMode === 'quick' && (
              <div className="p-6 bg-slate-50 rounded-xl border border-slate-200/80 space-y-4">
                <form onSubmit={handleManualSubmit} className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Input NISN / Barcode Scanner Fisik:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={manualCode}
                      onChange={(e) => setManualCode(e.target.value)}
                      placeholder="Masukkan NISN atau ID Siswa..."
                      className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700"
                    >
                      Verifikasi
                    </button>
                  </div>
                </form>

                {/* Fast One-Click Demo buttons */}
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 mb-2">Demo Cepat Presensi Sekali Klik:</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {students.slice(0, 6).map(s => (
                      <button
                        key={s.id}
                        onClick={() => handleScanCode(s.nisn, 'Demo QR')}
                        className="p-2 text-left bg-white border border-slate-200 rounded-lg hover:border-emerald-500 hover:bg-emerald-50/40 transition-all text-xs"
                      >
                        <div className="font-semibold text-slate-800 truncate">{s.nama}</div>
                        <div className="text-[10px] text-slate-500">{s.kelas}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Instant Verification Card (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Hasil Verifikasi Presensi
                </h3>
                {lastResult && (
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                    lastResult.success ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}>
                    {lastResult.success ? 'BERHASIL' : 'DITOLAK'}
                  </span>
                )}
              </div>

              {/* CARD DETAILS WHEN SCANNED */}
              {lastResult ? (
                lastResult.success ? (
                  <div className="py-4 space-y-4">
                    <div className="flex items-center gap-4">
                      <img
                        src={lastResult.person.foto}
                        alt={lastResult.person.nama}
                        className="w-16 h-16 rounded-xl object-cover border-2 border-emerald-500 shadow-sm"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                          {lastResult.tipe === 'siswa' ? 'Siswa Terdaftar' : 'Tenaga Pendidik / Guru'}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 mt-1 truncate">
                          {lastResult.person.nama}
                        </h4>
                        <p className="text-xs text-slate-500">
                          {lastResult.tipe === 'siswa' ? `${lastResult.person.kelas} • NISN: ${lastResult.person.nisn}` : `${lastResult.person.mapel} • NIP: ${lastResult.person.nip}`}
                        </p>
                      </div>
                    </div>

                    {/* Attendance Meta Grid */}
                    <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 font-medium block">Tipe Presensi</span>
                        <span className="font-bold text-slate-800 capitalize">Presensi {lastResult.scanType}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-medium block">Waktu Tercatat</span>
                        <span className="font-bold text-slate-800">{lastResult.jam} WIB</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-medium block">Metode</span>
                        <span className="font-semibold text-slate-700">{lastResult.metode}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-medium block">Status</span>
                        <span className={`font-bold ${lastResult.isLate ? 'text-amber-600' : 'text-emerald-600'}`}>
                          {lastResult.isLate ? 'Terlambat' : 'Tepat Waktu'}
                        </span>
                      </div>
                    </div>

                    {/* Status Pengiriman WhatsApp (sesuai hasil dari server) */}
                    {(() => {
                      const state = lastResult.waState;
                      const tone = {
                        Terkirim: 'bg-emerald-50/70 border-emerald-200/80 text-emerald-800',
                        pending: 'bg-amber-50/70 border-amber-200/80 text-amber-800',
                        Gagal: 'bg-rose-50/70 border-rose-200/80 text-rose-800',
                        off: 'bg-slate-50 border-slate-200/80 text-slate-600'
                      }[state] || 'bg-slate-50 border-slate-200/80 text-slate-600';
                      const badge = { Terkirim: 'TERKIRIM', pending: 'MENGIRIM...', Gagal: 'GAGAL', off: 'NONAKTIF' }[state];
                      return (
                        <div className={`p-3 border rounded-xl space-y-1.5 ${tone}`}>
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <div className="flex items-center gap-1.5">
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>Notifikasi WhatsApp Fonnte</span>
                            </div>
                            <span className="text-[10px] bg-white/60 px-1.5 py-0.2 rounded font-bold">{badge}</span>
                          </div>
                          <p className="text-[11px] leading-relaxed font-sans">
                            {state === 'Terkirim' && <>Pesan diteruskan ke Fonnte untuk nomor wali murid (<strong>{lastResult.waTarget}</strong>).</>}
                            {state === 'pending' && 'Mengirim pesan ke wali murid...'}
                            {state === 'Gagal' && <>Pesan tidak terkirim: {lastResult.waError || 'terjadi kesalahan.'}</>}
                            {state === 'off' && 'Kirim otomatis untuk jenis presensi ini sedang dinonaktifkan di pengaturan WhatsApp Gateway.'}
                          </p>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="py-8 text-center space-y-2">
                    <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 mx-auto flex items-center justify-center">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-900">Gagal Memverifikasi</h4>
                    <p className="text-xs text-rose-600 max-w-xs mx-auto">{lastResult.message}</p>
                  </div>
                )
              ) : (
                <div className="py-12 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-dashed border-slate-300 mx-auto flex items-center justify-center text-slate-400">
                    <QrCode className="w-7 h-7" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-700">Menunggu Pemindaian</h4>
                    <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1">
                      Arahkan QR Code ke kamera atau tempelkan kartu RFID pada alat pembaca.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Recent Scans Mini Feed */}
            {recentScans.length > 0 && (
              <div className="border-t border-slate-100 pt-3">
                <span className="text-[11px] font-semibold text-slate-500 block mb-2">
                  Aktivitas Terakhir:
                </span>
                <div className="space-y-1.5">
                  {recentScans.map((r, idx) => (
                    <div key={idx} className="flex items-center justify-between text-[11px] p-2 bg-slate-50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="font-semibold text-slate-800">{r.person.nama}</span>
                      </div>
                      <span className="text-slate-500 font-mono">{r.jam}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
