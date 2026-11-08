import React, { useState, useEffect } from 'react';
import { 
  MessageSquareShare, 
  Send, 
  Key, 
  CheckCircle2, 
  AlertCircle,
  Save, 
  Trash2,
  Sparkles
} from 'lucide-react';
import { fetchWaConfig, saveWaToken, clearWaToken } from '../services/api';
import { todayLocal } from '../utils/date';
import { DEFAULT_TEMPLATE_ALFA } from '../data/waDefaults';

const SAMPLE_JAM = '06:45';
const SAMPLE_KELAS = 'XII MIPA 1';

const fillTemplate = (template, values) =>
  Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, value),
    template || ''
  );

export default function WhatsAppGateway({ 
  waConfig, 
  onSaveConfig, 
  waLogs, 
  onSendTestWa 
}) {
  // Token tidak pernah disimpan di data biasa; hanya dikelola lewat server.
  const [config, setConfig] = useState(() => {
    const { apiKey, provider, senderNumber, ...rest } = waConfig;
    return { autoSendAlfa: false, templateAlfa: DEFAULT_TEMPLATE_ALFA, ...rest };
  });
  const [tokenStatus, setTokenStatus] = useState(null); // { tokenSet, tokenSource, tokenHint }
  const [tokenError, setTokenError] = useState(null);
  const [tokenInput, setTokenInput] = useState('');
  const [testNumber, setTestNumber] = useState('');
  const [testStudent, setTestStudent] = useState('Siswa Uji Coba');
  const [notice, setNotice] = useState(null); // { success, text }
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [activeTab, setActiveTab] = useState('config'); // 'config' | 'logs'

  useEffect(() => {
    fetchWaConfig()
      .then(setTokenStatus)
      .catch(err => setTokenError(err.message));
  }, []);

  const showNotice = (success, text, ms = 4000) => {
    setNotice({ success, text });
    setTimeout(() => setNotice(null), ms);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      if (tokenInput.trim()) {
        setTokenStatus(await saveWaToken(tokenInput.trim()));
        setTokenInput('');
      }
      onSaveConfig(config);
      showNotice(true, 'Konfigurasi WhatsApp Gateway berhasil disimpan!');
    } catch (err) {
      showNotice(false, `Gagal menyimpan token: ${err.message}`, 6000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearToken = async () => {
    if (!window.confirm('Hapus token Fonnte dari server? Pengiriman WhatsApp akan berhenti sampai token diisi lagi.')) return;
    try {
      setTokenStatus(await clearWaToken());
      showNotice(true, 'Token Fonnte dihapus.');
    } catch (err) {
      showNotice(false, err.message, 6000);
    }
  };

  const handleTestSend = async (e) => {
    e.preventDefault();
    setIsTesting(true);
    try {
      const log = await onSendTestWa({ target: testNumber, nama: testStudent });
      if (log.status === 'Terkirim') {
        showNotice(true, `Pesan uji coba diteruskan ke Fonnte untuk ${log.target}. Cek WhatsApp penerima.`, 6000);
      } else {
        showNotice(false, `Pesan uji coba gagal: ${log.keterangan || 'terjadi kesalahan.'}`, 7000);
      }
    } catch (err) {
      showNotice(false, `Pesan uji coba gagal: ${err.message}`, 7000);
    } finally {
      setIsTesting(false);
    }
  };

  const previewMessage = fillTemplate(config.templateMasuk, {
    nama: testStudent,
    kelas: SAMPLE_KELAS,
    jam: SAMPLE_JAM,
    tanggal: todayLocal()
  });

  const tokenManagedByEnv = tokenStatus?.tokenSource === 'env';

  const statusBadge = (log) => {
    if (log.status === 'Terkirim') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" />
          <span>Terkirim</span>
        </span>
      );
    }
    if (log.status === 'Gagal') {
      return (
        <span
          title={log.keterangan}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200"
        >
          <AlertCircle className="w-3 h-3" />
          <span>Gagal</span>
        </span>
      );
    }
    // Log lama dari versi simulasi (belum benar-benar dikirim)
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
        <span>Simulasi</span>
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <MessageSquareShare className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900 tracking-tight">WhatsApp Gateway API (Fonnte)</h2>
            {tokenStatus?.tokenSet ? (
              <span className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-emerald-50 text-emerald-700 rounded-md border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                Token terpasang
              </span>
            ) : (
              <span className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-amber-50 text-amber-700 rounded-md border border-amber-200">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                {tokenStatus ? 'Token belum diatur' : 'Memeriksa...'}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Otomatisasi pengiriman pesan presensi masuk dan pulang ke WhatsApp wali murid.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setActiveTab('config')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'config' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Pengaturan & Template
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'logs' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Log Pesan ({waLogs.length})
          </button>
        </div>
      </div>

      {notice && (
        <div className={`p-3 border rounded-xl text-xs flex items-center gap-2 animate-in fade-in ${
          notice.success
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {notice.success
            ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      {activeTab === 'config' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Form Konfigurasi (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 pb-2 border-b border-slate-100">
              Kredensial Fonnte
            </h3>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Token Device Fonnte</label>
                <div className="relative">
                  <Key className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    autoComplete="off"
                    value={tokenInput}
                    disabled={tokenManagedByEnv}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder={
                      tokenManagedByEnv
                        ? 'Dikelola lewat FONNTE_TOKEN di server'
                        : tokenStatus?.tokenSet
                          ? `•••• ${tokenStatus.tokenHint} (tersimpan, isi untuk mengganti)`
                          : 'Tempel token dari dashboard Fonnte'
                    }
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono outline-none focus:bg-white disabled:opacity-60"
                  />
                </div>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-[10px] text-slate-400">
                    Token disimpan di server dan tidak pernah ditampilkan kembali. Ambil di fonnte.com &gt; Device &gt; Token.
                  </p>
                  {tokenStatus?.tokenSource === 'store' && (
                    <button
                      type="button"
                      onClick={handleClearToken}
                      className="flex items-center gap-1 text-[10px] font-semibold text-rose-600 hover:text-rose-700 shrink-0 ml-3"
                    >
                      <Trash2 className="w-3 h-3" />
                      Hapus token
                    </button>
                  )}
                </div>
                {tokenError && <p className="text-[10px] text-rose-600 mt-1">{tokenError}</p>}
              </div>

              <div className="pt-2 border-t border-slate-100">
                <label className="font-semibold text-slate-700 block mb-1">
                  Template Pesan Masuk (Hadir)
                </label>
                <textarea
                  rows={4}
                  value={config.templateMasuk}
                  onChange={(e) => setConfig({ ...config, templateMasuk: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] outline-none"
                />
                <p className="text-[10px] text-slate-400 mt-1">Variabel tersedia: {'{nama}'}, {'{kelas}'}, {'{jam}'}, {'{tanggal}'}</p>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Template Pesan Pulang
                </label>
                <textarea
                  rows={3}
                  value={config.templatePulang}
                  onChange={(e) => setConfig({ ...config, templatePulang: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Template Pesan Alfa
                </label>
                <textarea
                  rows={3}
                  value={config.templateAlfa}
                  onChange={(e) => setConfig({ ...config, templateAlfa: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] outline-none"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  {'{jam}'} berisi batas jam alfa. Alfa dicatat otomatis jika diaktifkan di Pengaturan Umum Sekolah.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(config.autoSendMasuk)}
                    onChange={(e) => setConfig({ ...config, autoSendMasuk: e.target.checked })}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Kirim Otomatis saat Scan Masuk</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(config.autoSendPulang)}
                    onChange={(e) => setConfig({ ...config, autoSendPulang: e.target.checked })}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Kirim Otomatis saat Scan Pulang</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(config.autoSendAlfa)}
                    onChange={(e) => setConfig({ ...config, autoSendAlfa: e.target.checked })}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Kirim Otomatis saat Dicatat Alfa</span>
                </label>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white rounded-lg font-semibold shadow-xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'Menyimpan...' : 'Simpan Konfigurasi'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Uji Coba Kirim (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 pb-2 border-b border-slate-100 flex items-center justify-between">
                <span>Uji Coba Kirim WhatsApp</span>
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              </h3>

              <form onSubmit={handleTestSend} className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Nomor WhatsApp Tujuan</label>
                  <input
                    type="text"
                    required
                    value={testNumber}
                    onChange={(e) => setTestNumber(e.target.value)}
                    placeholder="08123456789 atau 628123456789"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Nama Siswa (untuk pratinjau)</label>
                  <input
                    type="text"
                    value={testStudent}
                    onChange={(e) => setTestStudent(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                  />
                </div>

                {/* Preview Box: memakai template masuk yang sedang diisi */}
                <div className="p-3 bg-emerald-50/50 border border-emerald-200/70 rounded-xl space-y-1">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Pratinjau Template Masuk:</span>
                  <p className="text-[11px] text-slate-700 whitespace-pre-wrap font-sans">{previewMessage}</p>
                </div>

                <button
                  type="submit"
                  disabled={isTesting || !tokenStatus?.tokenSet}
                  className="w-full flex items-center justify-center gap-2 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-lg font-semibold shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isTesting ? 'Mengirim...' : 'Kirim Pesan Uji Coba'}</span>
                </button>
                {!tokenStatus?.tokenSet && (
                  <p className="text-[10px] text-amber-700">Isi dan simpan token Fonnte terlebih dahulu.</p>
                )}
              </form>
            </div>
          </div>
        </div>
      ) : (
        /* Logs Table */
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/80 text-slate-500 border-b border-slate-200/80 uppercase font-semibold text-[10px] tracking-wider">
                  <th className="py-2.5 px-4">Waktu</th>
                  <th className="py-2.5 px-3">Nomor Tujuan</th>
                  <th className="py-2.5 px-3">Siswa / Rombel</th>
                  <th className="py-2.5 px-3">Tipe</th>
                  <th className="py-2.5 px-3">Isi Pesan</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {waLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {log.waktu} WIB
                    </td>
                    <td className="py-3 px-3 font-mono font-medium text-slate-700">
                      {log.target}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900">{log.nama}</div>
                      <div className="text-[10px] text-slate-400">{log.kelas}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                        {log.tipe}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-600 max-w-xs">
                      <div className="truncate" title={log.pesan}>{log.pesan}</div>
                      {log.status === 'Gagal' && log.keterangan && (
                        <div className="text-[10px] text-rose-600 mt-0.5">{log.keterangan}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {statusBadge(log)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
