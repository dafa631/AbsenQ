import React, { useState } from 'react';
import { 
  MessageSquareShare, 
  Send, 
  Key, 
  Phone, 
  CheckCircle2, 
  Radio, 
  Save, 
  History,
  FileText,
  Sparkles
} from 'lucide-react';

export default function WhatsAppGateway({ 
  waConfig, 
  onSaveConfig, 
  waLogs, 
  onSendTestWa 
}) {
  const [config, setConfig] = useState({ ...waConfig });
  const [testNumber, setTestNumber] = useState('6281234567890');
  const [testStudent, setTestStudent] = useState('Ahmad Fathan Pratama');
  const [testStatusMsg, setTestStatusMsg] = useState(null);
  const [activeTab, setActiveTab] = useState('config'); // 'config' | 'logs'

  const handleSave = (e) => {
    e.preventDefault();
    onSaveConfig(config);
    setTestStatusMsg({ success: true, text: 'Konfigurasi WhatsApp Gateway berhasil disimpan!' });
    setTimeout(() => setTestStatusMsg(null), 3000);
  };

  const handleTestSend = (e) => {
    e.preventDefault();
    onSendTestWa({
      target: testNumber,
      nama: testStudent,
      kelas: 'XII MIPA 1',
      jam: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    });
    setTestStatusMsg({ success: true, text: `Pesan uji coba berhasil dikirim ke ${testNumber}!` });
    setTimeout(() => setTestStatusMsg(null), 3500);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <MessageSquareShare className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900 tracking-tight">WhatsApp Gateway API (Fonnte)</h2>
            <span className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-emerald-50 text-emerald-700 rounded-md border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Connected
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Otomatisasi pengiriman pesan presensi masuk, pulang, dan alfa ke WhatsApp wali murid.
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

      {testStatusMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{testStatusMsg.text}</span>
        </div>
      )}

      {activeTab === 'config' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Form Konfigurasi (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 pb-2 border-b border-slate-100">
              Kredensial WhatsApp API
            </h3>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Provider API</label>
                  <select
                    value={config.provider}
                    onChange={(e) => setConfig({ ...config, provider: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-medium"
                  >
                    <option value="Fonnte">Fonnte (Rekomendasi)</option>
                    <option value="Wablas">Wablas</option>
                    <option value="Starsender">Starsender</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Nomor Pengirim (Device)</label>
                  <input
                    type="text"
                    value={config.senderNumber}
                    onChange={(e) => setConfig({ ...config, senderNumber: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">API Token / Secret Key</label>
                <div className="relative">
                  <Key className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    value={config.apiKey}
                    onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono outline-none focus:bg-white"
                  />
                </div>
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

              <div className="flex items-center gap-4 pt-2">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={config.autoSendMasuk}
                    onChange={(e) => setConfig({ ...config, autoSendMasuk: e.target.checked })}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Kirim Otomatis saat Scan Masuk</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={config.autoSendPulang}
                    onChange={(e) => setConfig({ ...config, autoSendPulang: e.target.checked })}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Kirim Otomatis saat Scan Pulang</span>
                </label>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold shadow-xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Konfigurasi</span>
                </button>
              </div>
            </form>
          </div>

          {/* Test Dispatch Sandbox (5 cols) */}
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
                    value={testNumber}
                    onChange={(e) => setTestNumber(e.target.value)}
                    placeholder="6281234567890"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Simulasi Nama Siswa</label>
                  <input
                    type="text"
                    value={testStudent}
                    onChange={(e) => setTestStudent(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                  />
                </div>

                {/* Preview Box */}
                <div className="p-3 bg-emerald-50/50 border border-emerald-200/70 rounded-xl space-y-1">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Preview Pesan:</span>
                  <p className="text-[11px] text-slate-700 whitespace-pre-wrap font-sans">
                    Assalamualaikum Bpk/Ibu Wali Murid,
                    <br/><br/>
                    Kami informasikan bahwa ananda *{testStudent}* (Kelas: *XII MIPA 1*) telah HADIR di sekolah pada pukul *06:45 WIB*.
                    <br/><br/>
                    _Sistem Presensi Digital SMAN 1_
                  </p>
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Kirim Pesan Uji Coba</span>
                </button>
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
                    <td className="py-3 px-3 text-slate-600 max-w-xs truncate">
                      {log.pesan}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{log.status}</span>
                      </span>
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

