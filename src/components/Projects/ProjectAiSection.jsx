import React, { useState, useCallback } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Mic, MicOff, Sparkles, X, Zap } from 'lucide-react';
import { parseProjectWithGemini } from '../../lib/projectAi';
import { useSpeechToText } from '../../hooks/Projects/useSpeechToText';

const ProjectAiSection = ({ assets = [], onApplyResult }) => {
  const [promptText, setPromptText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });
  const [pendingPaidConfirm, setPendingPaidConfirm] = useState(false);

  const handleTranscript = useCallback((chunk) => {
    setPromptText((prev) => `${prev ? `${prev.trim()} ` : ''}${chunk}`);
  }, []);

  const { isListening, isMobileDevice, isSupported, speechError, toggleListening, stopListening } =
    useSpeechToText(handleTranscript);

  const runAI = async (usePaidOnly = false) => {
    if (!promptText.trim() || aiLoading) return;
    if (isListening) stopListening();

    setAiLoading(true);
    setPendingPaidConfirm(false);
    setStatus({ type: '', text: '' });

    try {
      const result = await parseProjectWithGemini(promptText, assets, { usePaidOnly });
      onApplyResult(result);
      setStatus({
        type: 'success',
        text: `Berhasil diisi AI (${result.tools.length} alat, ${result.tasks.length} langkah kerja terdeteksi).`,
      });
    } catch (err) {
      if (err?.code === 'ALL_FREE_FAILED') {
        setPendingPaidConfirm(true);
      } else {
        setStatus({
          type: 'error',
          text: err?.message || 'Gagal memproses input AI. Coba ulangi.',
        });
      }
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-cyan-500/30 bg-slate-950/80 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400 uppercase tracking-wider">
          <Sparkles size={14} />
          Buat Cepat Suara / AI
        </span>
        <span className="font-mono text-[10px] font-bold text-emerald-400">
          Multi-Token Gemini
        </span>
      </div>

      <div className="relative">
        <textarea
          rows={2}
          aria-label="Perintah suara atau teks untuk AI project"
          value={promptText}
          onChange={(e) => setPromptText(e.target.value)}
          placeholder={
            isMobileDevice
              ? 'Ketik atau pakai mikrofon keyboard HP: "Servis Asus ROG klien Budi, butuh thermal paste 1, cek fan & tes suhu"'
              : 'Contoh: "Servis laptop Asus ROG klien Budi, ganti thermal paste 1 dan bersihkan fan, langkah bongkar, bersihkan, tes suhu"'
          }
          className="w-full rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 pr-8 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none resize-none"
        />
        {promptText && (
          <button
            type="button"
            onClick={() => setPromptText('')}
            title="Bersihkan teks"
            aria-label="Bersihkan teks AI"
            className="absolute right-2 top-2 rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {isListening && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-[11px] font-semibold text-rose-300">
          <span className="h-2 w-2 rounded-full bg-rose-400 animate-ping" />
          <span>Mendengarkan... ucapkan detail project lalu klik Stop Mic jika selesai.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {!isMobileDevice && isSupported && (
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
          {isMobileDevice && (
            <span className="text-[11px] text-slate-400">
              Gunakan ikon mic keyboard HP untuk dikte suara.
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!promptText.trim() || aiLoading}
          onClick={() => runAI(false)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50 transition-all"
        >
          {aiLoading ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
          <span>{aiLoading ? 'Memproses...' : 'Isi Otomatis AI'}</span>
        </button>
      </div>

      {pendingPaidConfirm && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 space-y-2">
          <p className="text-xs font-bold text-rose-200">
            Semua akun gratis Gemini gagal atau mencapai batas. Beralih ke RelayRouter (berbayar)?
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => runAI(true)}
              className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
            >
              Gunakan RelayRouter
            </button>
            <button
              type="button"
              onClick={() => setPendingPaidConfirm(false)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-300"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {(speechError || status.text) && (
        <div
          className={`flex items-start gap-2 rounded-xl px-3 py-2 text-[11px] font-medium ${
            speechError || status.type === 'error'
              ? 'border border-rose-500/30 bg-rose-500/10 text-rose-300'
              : 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          {speechError || status.type === 'error' ? (
            <AlertCircle size={14} className="shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
          )}
          <span>{speechError || status.text}</span>
        </div>
      )}
    </div>
  );
};

export default ProjectAiSection;
