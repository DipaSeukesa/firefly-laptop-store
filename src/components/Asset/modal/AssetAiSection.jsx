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

const RAKS = ['RK1', 'RK2', 'RK3', 'MJ1', 'MJ2', 'MJ3'];
const WADAHS = [
  { id: '', label: 'Tanpa Box' },
  { id: 'BX', label: 'Donat (BX)' },
  { id: 'TB', label: 'Toolbox (TB)' },
  { id: 'TW', label: 'Box 500ml (TW)' },
];

const AssetAiSection = ({
  aiPrompt,
  setAiPrompt,
  isListening,
  toggleListening,
  isMobileDevice,
  uploadingPhoto,
  aiLoading,
  handleAssetPhotoScan,
  handleProcessAI,
  aiLogs,
  pendingPaidConfirm,
  handleConfirmPaidFallback,
  setPendingPaidConfirm,
  aiStatus,
  missingQuestions,
  formData,
  categoriesSuggest = [],
  resolveQuestion,
  onConfirmAiPrice,
  onConfirmAiSpecs,
  onOpenManualEdit,
}) => {
  const [scanMenuOpen, setScanMenuOpen] = useState(false);
  const [draftValues, setDraftValues] = useState({});
  const [locRak, setLocRak] = useState('');
  const [locWadah, setLocWadah] = useState('');
  const [locWadahNo, setLocWadahNo] = useState('');
  const [locCupType, setLocCupType] = useState('');
  const [locCupNo, setLocCupNo] = useState('');
  const [editingPrice, setEditingPrice] = useState(false);
  const [priceDraft, setPriceDraft] = useState('');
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
          Registrasi Aset Cepat (AI)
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
              ? 'Ketik atau pakai mic Gboard: "Adaptor Acer 65W modal 90rb dan pasta thermal 2 pcs di rak 2"'
              : 'Contoh: "Adaptor Acer 65W ADP-65JH BB modal 95rb dan Obeng Precision set di rak 2"'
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
          <span>Mendengarkan... ucapkan nama barang/aset lalu klik Stop Mic jika selesai.</span>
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
                  : 'border border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400 hover:text-cyan-300'
              }`}
            >
              {isListening ? <MicOff size={14} /> : <Mic size={14} />}
              <span>{isListening ? 'Stop Mic' : 'Bicara'}</span>
            </button>
          )}

          {/* Scan Foto Barang / Nota (Kamera atau Galeri) */}
          <div className="relative" ref={scanMenuRef}>
            <button
              type="button"
              disabled={uploadingPhoto || aiLoading}
              onClick={() => setScanMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3 py-2 text-xs font-bold text-indigo-300 hover:bg-indigo-500/25 transition-all disabled:opacity-50"
            >
              {uploadingPhoto ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Camera size={14} />
              )}
              <span>{uploadingPhoto ? 'Mengompres...' : 'Scan Foto / Nota'}</span>
            </button>

            {scanMenuOpen && (
              <div className="absolute left-0 top-full mt-1.5 z-30 w-48 rounded-xl border border-slate-700 bg-slate-900 p-1.5 shadow-2xl">
                <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-cyan-300 transition-colors">
                  <Camera size={14} className="text-cyan-400" />
                  <span>Ambil Kamera</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => {
                      setScanMenuOpen(false);
                      handleAssetPhotoScan(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-indigo-300 transition-colors">
                  <ImageIcon size={14} className="text-indigo-400" />
                  <span>Pilih dari Galeri</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      setScanMenuOpen(false);
                      handleAssetPhotoScan(e.target.files?.[0]);
                      e.target.value = '';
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
          onClick={handleProcessAI}
          disabled={aiLoading || uploadingPhoto}
          className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 transition-all disabled:opacity-50"
        >
          {aiLoading ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
          <span>{aiLoading ? 'Menganalisa...' : 'Proses AI'}</span>
        </button>
      </div>

      {/* Log Proses AI */}
      {aiLogs.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5 space-y-1 max-h-28 overflow-y-auto">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">
            Log Proses AI (Akun & Model)
          </div>
          {aiLogs.map((log, i) => (
            <div
              key={i}
              className={`font-mono text-[10px] leading-snug ${
                log.status === 'success'
                  ? 'text-emerald-400'
                  : log.status === 'error' || log.status === 'exhausted'
                  ? 'text-rose-400'
                  : log.status === 'switching'
                  ? 'text-amber-300'
                  : 'text-slate-300'
              }`}
            >
              [{log.time}] {log.message}
            </div>
          ))}
        </div>
      )}

      {/* Konfirmasi Fallback Berbayar RelayRouter */}
      {pendingPaidConfirm && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 space-y-2">
          <div className="flex items-start gap-2 text-xs font-bold text-amber-300">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>
              Semua akun Gemini gratis gagal atau habis kuota. Gunakan akun berbayar RelayRouter (Claude)?
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleConfirmPaidFallback}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors"
            >
              Ya, Pakai RelayRouter
            </button>
            <button
              type="button"
              onClick={() => setPendingPaidConfirm(null)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {aiStatus.text && (
        <div
          className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
            aiStatus.type === 'error'
              ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
              : aiStatus.type === 'warning'
              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
          }`}
        >
          {aiStatus.type === 'success' ? (
            <CheckCircle2 size={14} className="shrink-0" />
          ) : (
            <AlertCircle size={14} className="shrink-0" />
          )}
          <span>{aiStatus.text}</span>
        </div>
      )}

      {/* Konfirmasi Data Kosong / Belum Lengkap */}
      {missingQuestions.length > 0 && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
            <HelpCircle size={14} />
            <span>Data ini masih kosong — lengkapi langsung di sini:</span>
          </div>

          {missingQuestions.map((q) => (
            <div key={q.field} className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-200">{q.question}</p>

              {(q.type === 'number' || q.type === 'text') && (
                <div className="flex items-center gap-2">
                  <input
                    type={q.type === 'number' ? 'number' : 'text'}
                    placeholder={
                      q.type === 'number' ? 'Contoh: 95000' : 'Nama barang / aset...'
                    }
                    value={draftValues[q.field] ?? ''}
                    onChange={(e) =>
                      setDraftValues((prev) => ({ ...prev, [q.field]: e.target.value }))
                    }
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const raw = draftValues[q.field];
                      const val = q.type === 'number' ? Number(raw) : String(raw || '').trim();
                      if ((q.type === 'number' && val > 0) || (q.type === 'text' && val)) {
                        resolveQuestion(q.field, val);
                        setDraftValues((prev) => ({ ...prev, [q.field]: '' }));
                      }
                    }}
                    className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                  >
                    OK
                  </button>
                </div>
              )}

              {q.type === 'kategori_barang' && (
                <div className="flex flex-wrap gap-1.5">
                  {categoriesSuggest.slice(0, 8).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => resolveQuestion('kategori_barang', cat)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                        formData.kategori_barang === cat
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-500/60'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}

              {q.type === 'lokasi' && (() => {
                const activeRak = locRak || q.prefillRak || '';
                const builtLoc = [
                  activeRak,
                  locWadah && locWadahNo ? `${locWadah}${locWadahNo}` : '',
                  locCupType && locCupNo ? `${locCupType}${locCupNo}` : '',
                ]
                  .filter(Boolean)
                  .join('-');

                return (
                  <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/80 p-2.5">
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 mb-1">
                        1. Rak / Meja
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {RAKS.map((rak) => (
                          <button
                            key={rak}
                            type="button"
                            onClick={() => setLocRak(rak)}
                            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition-all ${
                              activeRak === rak
                                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-cyan-500/50'
                            }`}
                          >
                            {rak}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] font-bold text-slate-400 mb-1">
                        2. Box / Wadah Induk (Opsional)
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {WADAHS.map((w) => (
                          <button
                            key={w.id || 'none'}
                            type="button"
                            onClick={() => {
                              setLocWadah(w.id);
                              if (!w.id) setLocWadahNo('');
                            }}
                            className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition-all ${
                              locWadah === w.id
                                ? 'border-indigo-400 bg-indigo-500/20 text-indigo-200'
                                : 'border-slate-700 bg-slate-950 text-slate-300'
                            }`}
                          >
                            {w.label}
                          </button>
                        ))}
                        {locWadah && (
                          <input
                            type="number"
                            min="1"
                            placeholder="No."
                            value={locWadahNo}
                            onChange={(e) => setLocWadahNo(e.target.value)}
                            className="w-14 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-white focus:border-cyan-500 focus:outline-none"
                          />
                        )}
                      </div>
                    </div>

                    {locWadah && (
                      <div>
                        <div className="text-[10px] font-bold text-slate-400 mb-1">
                          3. Cup Kecil / Sub-Box (Opsional)
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {[
                            { id: '', label: 'Tanpa Cup' },
                            { id: 'CA', label: 'Cup A (CA)' },
                            { id: 'CB', label: 'Cup B (CB)' },
                          ].map((c) => (
                            <button
                              key={c.id || 'nocup'}
                              type="button"
                              onClick={() => {
                                setLocCupType(c.id);
                                if (!c.id) setLocCupNo('');
                              }}
                              className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition-all ${
                                locCupType === c.id
                                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                                  : 'border-slate-700 bg-slate-950 text-slate-300'
                              }`}
                            >
                              {c.label}
                            </button>
                          ))}
                          {locCupType && (
                            <input
                              type="number"
                              min="1"
                              placeholder="No."
                              value={locCupNo}
                              onChange={(e) => setLocCupNo(e.target.value)}
                              className="w-14 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-white focus:border-cyan-500 focus:outline-none"
                            />
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        placeholder="Atau ketik manual (mis. GUDANG-A)"
                        value={draftValues.lokasi_penyimpanan ?? builtLoc}
                        onChange={(e) =>
                          setDraftValues((prev) => ({
                            ...prev,
                            lokasi_penyimpanan: e.target.value.toUpperCase(),
                          }))
                        }
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-xs text-yellow-300 focus:border-cyan-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const finalLoc = (
                            draftValues.lokasi_penyimpanan ?? builtLoc
                          ).trim();
                          if (finalLoc) {
                            resolveQuestion('lokasi_penyimpanan', finalLoc, {
                              _locationConfirmed: true,
                            });
                            setDraftValues((prev) => ({ ...prev, lokasi_penyimpanan: undefined }));
                            setLocRak('');
                            setLocWadah('');
                            setLocWadahNo('');
                            setLocCupType('');
                            setLocCupNo('');
                          }
                        }}
                        className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                      >
                        Pakai Lokasi
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          ))}
        </div>
      )}

      {/* Konfirmasi Saran Harga Jual (+25% / E-Commerce) */}
      {formData._aiHargaJualSuggested && Number(formData.harga_jual_target) > 0 && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-300">
              Saran Harga Jual AI (+25%): Rp{' '}
              {Number(formData.harga_jual_target).toLocaleString('id-ID')}
            </span>
            {!editingPrice ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onConfirmAiPrice?.(true)}
                  className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-emerald-400"
                >
                  Setuju
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPriceDraft(String(formData.harga_jual_target || ''));
                    setEditingPrice(true);
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-cyan-400"
                >
                  Ubah
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  value={priceDraft}
                  onChange={(e) => setPriceDraft(e.target.value)}
                  className="w-28 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs text-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    onConfirmAiPrice?.(true, Number(priceDraft) || 0);
                    setEditingPrice(false);
                  }}
                  className="rounded-lg bg-cyan-500 px-2.5 py-1 text-[11px] font-bold text-slate-950"
                >
                  OK
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Konfirmasi Spesifikasi Proaktif AI */}
      {formData._aiSpekSuggested &&
        formData.spesifikasi &&
        Object.keys(formData.spesifikasi).length > 0 && (
          <div className="rounded-xl border border-indigo-500/35 bg-indigo-500/10 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-indigo-300">
                Spesifikasi Proaktif AI — setuju tambahkan spek ini?
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onConfirmAiSpecs?.(true)}
                  className="rounded-lg bg-indigo-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-400"
                >
                  Setuju
                </button>
                <button
                  type="button"
                  onClick={() => onOpenManualEdit?.()}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-cyan-400"
                >
                  Edit Spek
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(formData.spesifikasi).map(([k, v]) => (
                <span
                  key={k}
                  className="rounded-md border border-indigo-500/20 bg-slate-900/80 px-2 py-0.5 font-mono text-[10px] text-slate-200"
                >
                  <span className="text-indigo-300">{k}:</span> {String(v)}
                </span>
              ))}
            </div>
          </div>
        )}
    </div>
  );
};

export default AssetAiSection;
