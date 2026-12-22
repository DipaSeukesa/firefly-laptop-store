import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Mic,
  MicOff,
  Loader2,
  Zap,
  CheckCircle2,
  AlertCircle,
  Camera,
  Image as ImageIcon,
  HelpCircle,
  X,
} from 'lucide-react';
import WalletLogo from '../WalletLogo';
import { getSubcategoriesFor } from '../../../lib/financeCategories';

const AiAssistantSection = ({
  aiPrompt,
  setAiPrompt,
  isListening,
  toggleListening,
  isMobileDevice,
  uploadingPhoto,
  aiLoading,
  handleReceiptUpload,
  handleRunAI,
  aiLogs,
  pendingPaidConfirm,
  handleConfirmPaidFallback,
  setPendingPaidConfirm,
  aiStatus,
  missingQuestions,
  wallets,
  formData,
  resolveQuestion,
}) => {
  const [scanMenuOpen, setScanMenuOpen] = useState(false);
  const scanMenuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (scanMenuRef.current && !scanMenuRef.current.contains(e.target)) {
        setScanMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div className="mb-5 rounded-2xl border border-cyan-500/30 bg-slate-950/80 p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400 uppercase tracking-wider">
          <Sparkles size={14} />
          Catat Cepat Suara / AI
        </span>
        <span className="font-mono text-[10px] font-bold text-emerald-400">
          Multi-Token Gemini
        </span>
      </div>

      <div className="relative">
        <textarea
          rows={2}
          value={aiPrompt}
          onChange={(e) => setAiPrompt(e.target.value)}
          placeholder={
            isMobileDevice
              ? 'Ketik atau pakai mikrofon Google Keyboard (Gboard): "Cukur 20rb dan air mineral 5rb pakai cash"'
              : 'Contoh: "Cukur 20.000 dan beli air mineral 5.000 pakai dompet cash"'
          }
          className="w-full rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 pr-8 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none resize-none"
        />
        {aiPrompt && (
          <button
            type="button"
            onClick={() => setAiPrompt('')}
            title="Bersihkan teks"
            className="absolute right-2 top-2 rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {isListening && !isMobileDevice && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-[11px] font-semibold text-rose-300">
          <span className="h-2 w-2 rounded-full bg-rose-400 animate-ping" />
          <span>Mendengarkan... ucapkan transaksi Anda lalu klik Stop Mic jika selesai.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {!isMobileDevice && (
            <button
              type="button"
              onClick={toggleListening}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                isListening
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'border border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400'
              }`}
            >
              {isListening ? <MicOff size={14} /> : <Mic size={14} className="text-cyan-400" />}
              <span>{isListening ? 'Stop Mic' : 'Bicara'}</span>
            </button>
          )}

          {/* SCAN NOTA (AI) DENGAN PILIHAN KAMERA ATAU GALERI */}
          <div className="relative" ref={scanMenuRef}>
            <button
              type="button"
              disabled={uploadingPhoto || aiLoading}
              onClick={() => setScanMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 transition-all disabled:opacity-50"
              title="Pilih ambil foto kamera atau pilih dari galeri"
            >
              {uploadingPhoto ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Camera size={14} />
              )}
              <span>Scan Nota (AI)</span>
            </button>

            {scanMenuOpen && (
              <div className="absolute left-0 mt-2 w-48 rounded-2xl border border-slate-700 bg-slate-900/95 p-1.5 shadow-2xl backdrop-blur-xl z-[90] space-y-1">
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-100 hover:bg-cyan-500/15 hover:text-cyan-300 transition-colors">
                  <Camera size={15} className="text-cyan-400 shrink-0" />
                  <span>Buka Kamera</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    disabled={uploadingPhoto || aiLoading}
                    onChange={(e) => {
                      setScanMenuOpen(false);
                      handleReceiptUpload(e, true);
                    }}
                    className="hidden"
                  />
                </label>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-100 hover:bg-emerald-500/15 hover:text-emerald-300 transition-colors">
                  <ImageIcon size={15} className="text-emerald-400 shrink-0" />
                  <span>Pilih dari Galeri</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingPhoto || aiLoading}
                    onChange={(e) => {
                      setScanMenuOpen(false);
                      handleReceiptUpload(e, true);
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={!aiPrompt.trim() || aiLoading}
          onClick={() => handleRunAI(false)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50 transition-all"
        >
          {aiLoading ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
          <span>{aiLoading ? 'Memproses...' : 'Isi Otomatis AI'}</span>
        </button>
      </div>

      {/* LIVE LOG PROSES AKUN & MODEL AI */}
      {aiLogs.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5 space-y-1 max-h-32 overflow-y-auto">
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Log Proses AI (Akun & Model)
          </div>
          {aiLogs.map((log, idx) => (
            <div
              key={`${log.time}-${idx}`}
              className={`font-mono text-[11px] leading-snug ${
                log.status === 'success'
                  ? 'text-emerald-400'
                  : log.status === 'failed'
                  ? 'text-rose-400'
                  : log.status === 'switching'
                  ? 'text-amber-400'
                  : 'text-cyan-300'
              }`}
            >
              [{log.time}] {log.message}
            </div>
          ))}
        </div>
      )}

      {/* KONFIRMASI BERALIH KE AKUN BERBAYAR (RELAYROUTER) */}
      {pendingPaidConfirm && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 space-y-2.5">
          <p className="text-xs font-bold text-rose-200">
            Semua akun gratis Gemini gagal atau mencapai batas. Mau beralih ke akun berbayar
            RelayRouter?
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={aiLoading}
              onClick={handleConfirmPaidFallback}
              className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
            >
              Gunakan RelayRouter (Berbayar)
            </button>
            <button
              type="button"
              onClick={() => setPendingPaidConfirm(null)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-slate-100"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {aiStatus.text && (
        <div
          className={`flex items-start gap-2 rounded-xl px-3 py-2 text-[11px] font-medium ${
            aiStatus.type === 'error'
              ? 'border border-rose-500/30 bg-rose-500/10 text-rose-300'
              : 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          {aiStatus.type === 'error' ? (
            <AlertCircle size={14} className="shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
          )}
          <span>{aiStatus.text}</span>
        </div>
      )}

      {/* PERTANYAAN LANJUTAN JIKA DATA UCAPAN BELUM LENGKAP */}
      {missingQuestions.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
            <HelpCircle size={14} />
            <span>Data belum lengkap, bantu lengkapi:</span>
          </div>

          {missingQuestions.map((q) => (
            <div key={q.field} className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-100">{q.question}</p>

              {q.type === 'wallet' && (
                <div className="flex flex-wrap gap-1.5">
                  {wallets.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => resolveQuestion(q.field, w.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-100 hover:border-cyan-400 hover:text-cyan-300 transition-colors"
                    >
                      <WalletLogo name={w.name} className="h-4 w-4 rounded-md" />
                      <span>{w.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {q.type === 'sub_kategori' && (
                <div className="flex flex-wrap gap-1.5">
                  {getSubcategoriesFor(formData.tipe_transaksi, formData.kategori).map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => resolveQuestion('sub_kategori', sub)}
                      className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-100 hover:border-cyan-400 hover:text-cyan-300 transition-colors"
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              )}

              {q.type === 'number' && (
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="1"
                    placeholder="Masukkan nominal Rp..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (Number(e.target.value) > 0) {
                          resolveQuestion('jumlah', String(Number(e.target.value)));
                        }
                      }
                    }}
                    onBlur={(e) => {
                      if (Number(e.target.value) > 0) {
                        resolveQuestion('jumlah', String(Number(e.target.value)));
                      }
                    }}
                    className="h-9 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AiAssistantSection;
