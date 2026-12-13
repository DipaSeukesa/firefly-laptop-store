import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Sparkles,
  Mic,
  MicOff,
  Loader2,
  Zap,
  CheckCircle2,
  AlertCircle,
  Camera,
  Trash2,
  HelpCircle,
  Pencil,
  ChevronDown,
  ArrowRight,
} from 'lucide-react';
import {
  initSpeechRecognition,
  parseFinanceCommandWithGemini,
  parseFinanceReceiptWithGemini,
} from '../../lib/gemini';
import {
  CLOUDINARY_CONFIG,
  fetchImageUrlAsBase64,
  uploadToCloudinary,
} from '../../lib/cloudinary';
import WalletLogo from './WalletLogo';

const CLOUDINARY_FINANCE_FOLDER = CLOUDINARY_CONFIG.financeFolder;

const formatRupiah = (angka) => {
  if (!angka) return '';
  return new Intl.NumberFormat('id-ID').format(angka);
};

const parseAngka = (str) => {
  return str.toString().replace(/\./g, '');
};

const TransactionModal = ({
  showModal,
  setShowModal,
  formData,
  setFormData,
  handleSave,
  handleSaveBatch,
  wallets
}) => {
  const [aiPrompt, setAiPrompt] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState({ type: '', text: '' });
  const [missingQuestions, setMissingQuestions] = useState([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [aiLogs, setAiLogs] = useState([]);
  const [pendingPaidConfirm, setPendingPaidConfirm] = useState(null);
  const [batchItems, setBatchItems] = useState([]);
  const [selectedBatchIdx, setSelectedBatchIdx] = useState(0);
  const [savingBatch, setSavingBatch] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);
  const recognitionRef = useRef(null);

  const isMobileDevice =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  useEffect(() => {
    if (showModal) {
      // Jika sedang Edit transaksi lama (punya id), buka form manual otomatis; jika tambah baru, sembunyikan default-nya
      setShowManualForm(Boolean(formData.id));
    } else {
      if (recognitionRef.current && isListening) {
        recognitionRef.current.stop?.();
        setIsListening(false);
      }
      setBatchItems([]);
      setSelectedBatchIdx(0);
      setMissingQuestions([]);
      setShowManualForm(false);
    }
  }, [showModal, formData.id, isListening]);

  if (!showModal) return null;

  const computeMissingForItem = (item) => {
    const kat = (item.kategori || '').toLowerCase();
    const isIncome = kat.includes('pemasukan') || item.kategori === 'Pemasukan';
    const isExpense =
      kat.includes('pengeluaran') ||
      item.kategori === 'Pengeluaran' ||
      item.kategori === 'pembelian aset';
    const isTransfer = item.kategori === 'transfer';

    const missing = [];
    if (!item.jumlah || Number(item.jumlah) <= 0) {
      missing.push({ field: 'jumlah', question: 'Berapa nominal uangnya?', type: 'number' });
    }
    if ((isExpense || isTransfer) && !item.dari_wallet_id) {
      missing.push({ field: 'dari_wallet_id', question: 'Uangnya keluar dari dompet mana?', type: 'wallet' });
    }
    if ((isIncome || isTransfer) && !item.ke_wallet_id) {
      missing.push({ field: 'ke_wallet_id', question: 'Uangnya masuk / disimpan di dompet mana?', type: 'wallet' });
    }
    if (item.tipe_transaksi === 'pribadi' && !isTransfer && !item.sub_kategori) {
      missing.push({
        field: 'sub_kategori',
        question:
          item.kategori === 'Pemasukan'
            ? 'Masuk sub-jenis pemasukan pribadi apa?'
            : 'Masuk sub-jenis pengeluaran pribadi apa?',
        type: 'sub_kategori',
      });
    }
    return missing;
  };

  // Wrapper setFormData agar perubahan di form langsung tersinkron ke item batch yang sedang direview
  const updateFormAndBatch = (updater) => {
    setFormData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (batchItems.length > 0) {
        setBatchItems((prevBatch) =>
          prevBatch.map((it, idx) =>
            idx === selectedBatchIdx
              ? { ...it, ...next, missingFields: computeMissingForItem(next) }
              : it
          )
        );
      }
      return next;
    });
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop?.();
      setIsListening(false);
      return;
    }

    setAiStatus({ type: '', text: '' });
    if (!recognitionRef.current) {
      recognitionRef.current = initSpeechRecognition({
        onResult: (transcript) => {
          setAiPrompt(transcript);
        },
        onStatusChange: (status) => {
          setIsListening(status === 'LISTENING');
        },
        onError: (errMsg) => {
          setIsListening(false);
          setAiStatus({ type: 'error', text: errMsg });
        },
      });
    }
    if (!recognitionRef.current) {
      setAiStatus({
        type: 'error',
        text: 'Browser tidak mendukung Speech Recognition. Gunakan Google Chrome atau Microsoft Edge.',
      });
      return;
    }
    recognitionRef.current.start?.(aiPrompt);
  };

  const pushAiLog = (entry) => {
    setAiLogs((prev) => [...prev.slice(-7), entry]);
  };

  const applyParsedResult = (parsed, extraFields = {}) => {
    const provider = parsed.provider || 'AI';
    const rawItems = Array.isArray(parsed.items) && parsed.items.length > 0 ? parsed.items : [parsed];
    const normalizedBatch = rawItems.map((it) => {
      const { missingFields = [], ...cleanFields } = it;
      const merged = {
        ...cleanFields,
        ...extraFields,
        jumlah: cleanFields.jumlah ? String(cleanFields.jumlah) : '',
      };
      return {
        ...merged,
        missingFields: computeMissingForItem(merged),
      };
    });

    const first = normalizedBatch[0];
    setBatchItems(normalizedBatch);
    setSelectedBatchIdx(0);
    setFormData((prev) => ({
      ...prev,
      ...first,
    }));
    setMissingQuestions(first.missingFields || []);

    const totalMissing = normalizedBatch.reduce(
      (sum, it) => sum + (it.missingFields?.length || 0),
      0
    );

    setAiStatus({
      type: 'success',
      text:
        normalizedBatch.length > 1
          ? `Terdeteksi ${normalizedBatch.length} transaksi terpisah (${provider}). Periksa tiap item pada Panel Review di bawah.${
              totalMissing > 0 ? ` Ada ${totalMissing} data wajib yang perlu dilengkapi.` : ''
            }`
          : totalMissing > 0
          ? `Terisi via ${provider}. Jawab ${totalMissing} pertanyaan wajib di bawah.`
          : `Semua data wajib terisi otomatis via ${provider}! Siap disimpan.`,
    });
  };

  const handleSelectBatchItem = (idx) => {
    const target = batchItems[idx];
    if (!target) return;
    setSelectedBatchIdx(idx);
    setFormData((prev) => ({
      ...prev,
      ...target,
    }));
    setMissingQuestions(computeMissingForItem(target));
  };

  const handleRemoveBatchItem = (idx) => {
    const updated = batchItems.filter((_, i) => i !== idx);
    if (updated.length === 0) {
      setBatchItems([]);
      setSelectedBatchIdx(0);
      setMissingQuestions([]);
      return;
    }
    const nextIdx = Math.min(selectedBatchIdx, updated.length - 1);
    setBatchItems(updated);
    setSelectedBatchIdx(nextIdx);
    setFormData((prev) => ({ ...prev, ...updated[nextIdx] }));
    setMissingQuestions(computeMissingForItem(updated[nextIdx]));
  };

  const getWalletLabel = (walletId, fallbackText) => {
    if (!walletId) return fallbackText;
    return wallets.find((w) => String(w.id) === String(walletId))?.name || fallbackText;
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (batchItems.length >= 1 && handleSaveBatch) {
      const synced = batchItems.map((it, idx) =>
        idx === selectedBatchIdx ? { ...it, ...formData } : it
      );
      const invalidIdx = synced.findIndex((it) => computeMissingForItem(it).length > 0);
      if (invalidIdx !== -1) {
        handleSelectBatchItem(invalidIdx);
        setAiStatus({
          type: 'error',
          text: `Transaksi #${invalidIdx + 1} (${synced[invalidIdx].keterangan}) masih memiliki data wajib yang belum lengkap.`,
        });
        return;
      }
      setSavingBatch(true);
      try {
        await handleSaveBatch(synced);
        setBatchItems([]);
      } finally {
        setSavingBatch(false);
      }
      return;
    }
    await handleSave(e);
  };

  const handleRunAI = async (usePaidOnly = false) => {
    if (!aiPrompt.trim() || aiLoading) return;
    setAiLoading(true);
    setPendingPaidConfirm(null);
    if (!usePaidOnly) setAiLogs([]);
    setAiStatus({ type: '', text: '' });
    try {
      const parsed = await parseFinanceCommandWithGemini(aiPrompt, wallets, {
        onProgress: pushAiLog,
        usePaidOnly,
      });
      applyParsedResult(parsed);
    } catch (err) {
      if (err.code === 'ALL_FREE_FAILED') {
        setPendingPaidConfirm({ mode: 'text' });
        setAiStatus({
          type: 'error',
          text: err.message,
        });
      } else {
        setAiStatus({
          type: 'error',
          text: err.message || 'Gagal memproses perintah dengan Gemini AI.',
        });
      }
    } finally {
      setAiLoading(false);
    }
  };

  const resolveQuestion = (field, value) => {
    updateFormAndBatch((prev) => ({ ...prev, [field]: value }));
    setMissingQuestions((prev) => prev.filter((q) => q.field !== field));
  };

  const handleConfirmPaidFallback = async () => {
    if (!pendingPaidConfirm || aiLoading) return;
    if (pendingPaidConfirm.mode === 'text') {
      await handleRunAI(true);
      return;
    }
    if (pendingPaidConfirm.mode === 'receipt' && pendingPaidConfirm.imagePayload) {
      const { base64, mimeType, url } = pendingPaidConfirm.imagePayload;
      setAiLoading(true);
      setPendingPaidConfirm(null);
      setAiStatus({ type: '', text: '' });
      try {
        const parsed = await parseFinanceReceiptWithGemini(base64, mimeType, wallets, {
          onProgress: pushAiLog,
          usePaidOnly: true,
        });
        applyParsedResult(parsed, { foto_url: url });
      } catch (err) {
        setAiStatus({
          type: 'error',
          text: `Gagal scan nota via RelayRouter: ${err.message}`,
        });
      } finally {
        setAiLoading(false);
      }
    }
  };

  const handleReceiptUpload = async (e, autoScanAI = false) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setPendingPaidConfirm(null);
    if (autoScanAI) {
      setAiLoading(true);
      setAiLogs([]);
    }
    setAiStatus({ type: '', text: '' });

    try {
      // 1. Kompres & upload ke Cloudinary folder firefly/catatan keuangan
      const { url, compressedUrl } = await uploadToCloudinary(file, CLOUDINARY_FINANCE_FOLDER, {
        compress: true,
      });
      setFormData((prev) => ({ ...prev, foto_url: url }));

      // 2. Jika mode Scan Nota AI, ambil versi terkompresi Cloudinary -> scan lewat Gemini gratis dulu
      if (autoScanAI) {
        const { base64, mimeType } = await fetchImageUrlAsBase64(compressedUrl || url);
        try {
          const parsed = await parseFinanceReceiptWithGemini(base64, mimeType, wallets, {
            onProgress: pushAiLog,
          });
          applyParsedResult(parsed, { foto_url: url });
        } catch (aiErr) {
          if (aiErr.code === 'ALL_FREE_FAILED') {
            setPendingPaidConfirm({
              mode: 'receipt',
              imagePayload: { base64, mimeType, url },
            });
            setAiStatus({
              type: 'error',
              text: aiErr.message,
            });
          } else {
            throw aiErr;
          }
        }
      }
    } catch (err) {
      setAiStatus({
        type: 'error',
        text: `Gagal proses foto nota: ${err.message}`,
      });
    } finally {
      setUploadingPhoto(false);
      if (autoScanAI) setAiLoading(false);
      e.target.value = '';
    }
  };

  // Mencari wallet Aset Toko secara dinamis
  const asetWalletId = wallets.find(w => w.name.toLowerCase().includes("aset"))?.id;

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[80] flex justify-center items-center p-4">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-3xl p-6 sm:p-8 max-h-[92vh] overflow-y-auto shadow-2xl relative">

        <button
          type="button"
          onClick={() => setShowModal(false)}
          className="absolute top-5 right-5 p-2 bg-slate-800/80 hover:bg-slate-700 rounded-full text-slate-300 transition-colors"
        >
          <X size={18} />
        </button>

        <h2 className="font-display text-xl font-bold mb-4 text-slate-50">Input Transaksi</h2>

        {/* ASISTEN SUARA & GEMINI AI */}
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

              <label
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 transition-all ${
                  uploadingPhoto || aiLoading ? 'opacity-50 pointer-events-none' : ''
                }`}
                title="Foto / pilih struk -> kompres Cloudinary -> scan AI"
              >
                {uploadingPhoto ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Camera size={14} />
                )}
                <span>Scan Nota (AI)</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  disabled={uploadingPhoto || aiLoading}
                  onChange={(e) => handleReceiptUpload(e, true)}
                  className="hidden"
                />
              </label>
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
                      {(formData.kategori === 'Pemasukan'
                        ? ['Gaji Guru', 'Hibah', 'Lainnya']
                        : ['Makanan Pokok', 'Cemilan', 'Tanggungan', 'Kebutuhan Sekunder', 'Tagihan']
                      ).map((sub) => (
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

        {/* TABEL REVIEW VALIDASI HASIL AI (MUNCUL LANGSUNG TANPA PERLU KLIK MANUAL) */}
        {batchItems.length >= 1 && (
          <div className="mb-5 rounded-2xl border border-cyan-500/35 bg-slate-950/85 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-cyan-300 uppercase tracking-wider">
                Tabel Review AI ({batchItems.length} Transaksi)
              </span>
              <span className="text-[11px] text-slate-400">
                Periksa kategori, alur dompet & nominal di bawah
              </span>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {batchItems.map((item, idx) => {
                const isSelected = idx === selectedBatchIdx;
                const displayItem = isSelected ? formData : item;
                const missingList = computeMissingForItem(displayItem);
                const missingCount = missingList.length;

                const katLower = (displayItem.kategori || '').toLowerCase();
                const isIncome =
                  katLower.includes('pemasukan') || displayItem.kategori === 'Pemasukan';
                const isExpense =
                  katLower.includes('pengeluaran') ||
                  displayItem.kategori === 'Pengeluaran' ||
                  displayItem.kategori === 'pembelian aset';

                const fromLabel = isIncome
                  ? 'Sumber Luar'
                  : getWalletLabel(displayItem.dari_wallet_id, '⚠️ Pilih Dompet');
                const toLabel =
                  isExpense && displayItem.kategori !== 'pembelian aset'
                    ? 'Ke Luar'
                    : getWalletLabel(displayItem.ke_wallet_id, '⚠️ Pilih Dompet');

                return (
                  <div
                    key={idx}
                    className={`rounded-xl border p-3 transition-all ${
                      isSelected
                        ? 'border-cyan-400/70 bg-cyan-500/10'
                        : 'border-slate-800 bg-slate-900/75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold text-cyan-400">
                            #{idx + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-50 truncate">
                            {displayItem.keterangan || '(Tanpa keterangan)'}
                          </span>
                          <span
                            className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                              missingCount > 0
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            {missingCount > 0 ? `⚠️ ${missingCount} kurang` : '✓ Siap'}
                          </span>
                        </div>

                        {/* Label Lengkap: Tipe, Kategori, Sub-kategori, Tanggal WITA */}
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                          <span
                            className={`rounded px-1.5 py-0.5 font-bold uppercase ${
                              displayItem.tipe_transaksi === 'toko'
                                ? 'bg-indigo-500/20 text-indigo-300'
                                : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {displayItem.tipe_transaksi}
                          </span>
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-semibold text-slate-200">
                            {displayItem.kategori}
                          </span>
                          {displayItem.sub_kategori && (
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-300">
                              {displayItem.sub_kategori}
                            </span>
                          )}
                          <span className="font-mono text-slate-400">
                            {displayItem.tanggal}
                          </span>
                        </div>

                        {/* Alur Dompet & Nominal */}
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-1.5">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                            <span
                              className={
                                fromLabel.includes('⚠️') ? 'text-amber-400' : 'text-rose-300'
                              }
                            >
                              {fromLabel}
                            </span>
                            <ArrowRight size={11} className="text-slate-500" />
                            <span
                              className={
                                toLabel.includes('⚠️') ? 'text-amber-400' : 'text-emerald-300'
                              }
                            >
                              {toLabel}
                            </span>
                          </div>

                          <div className="font-mono text-xs font-bold text-emerald-400">
                            Rp {Number(displayItem.jumlah || 0).toLocaleString('id-ID')}
                            {Number(displayItem.harga_beli) > 0 && (
                              <span className="ml-1.5 text-[10px] text-slate-400">
                                (HPP: {Number(displayItem.harga_beli).toLocaleString('id-ID')})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            handleSelectBatchItem(idx);
                            setShowManualForm(true);
                          }}
                          title="Edit baris ini di form"
                          className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-amber-400 hover:border-amber-400"
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveBatchItem(idx)}
                          title="Hapus baris ini"
                          className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-rose-400 hover:border-rose-400"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TOMBOL TOGGLE INPUT MANUAL (TERSEMBUNYI SECARA DEFAULT) */}
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowManualForm((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950/75 px-3.5 py-2 text-xs font-bold text-slate-300 hover:border-cyan-400 hover:text-cyan-300 transition-colors"
          >
            <Pencil size={13} />
            <span>{showManualForm ? 'Sembunyikan Input Manual' : 'Input Manual / Edit Detail'}</span>
            <ChevronDown
              size={14}
              className={`transition-transform ${showManualForm ? 'rotate-180' : ''}`}
            />
          </button>
        </div>

        <form onSubmit={handleModalSubmit} className="space-y-4">
          {showManualForm && (
            <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/40 p-4">

          {/* Switch Toko / Pribadi */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-white/5 rounded-2xl border border-white/5">
            <button
              type="button"
              onClick={() => setFormData({ ...formData, tipe_transaksi: 'toko', kategori: 'pemasukan penjualan', dari_wallet_id: '', ke_wallet_id: '' })}
              className={`py-3 rounded-xl font-bold text-[10px] uppercase transition-all ${formData.tipe_transaksi === 'toko' ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}
            >
              Toko
            </button>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, tipe_transaksi: 'pribadi', kategori: 'Pemasukan', dari_wallet_id: '', ke_wallet_id: '' })}
              className={`py-3 rounded-xl font-bold text-[10px] uppercase transition-all ${formData.tipe_transaksi === 'pribadi' ? 'bg-rose-600 text-white' : 'text-slate-500'}`}
            >
              Pribadi
            </button>
          </div>

          {/* Baris Kategori & Tanggal */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase ml-2">Kategori</label>
              <select
                value={formData.kategori}
                onChange={e => {
                  const val = e.target.value;
                  let targetWallet = '';
                  // Automasi: Jika pembelian aset, langsung arahkan target ke ID Aset Toko
                  if (val === 'pembelian aset') targetWallet = asetWalletId || '';

                  setFormData({ ...formData, kategori: val, sub_kategori: '', dari_wallet_id: '', ke_wallet_id: targetWallet });
                }}
                className="w-full bg-slate-800 border border-white/10 p-4 rounded-2xl outline-none mt-1 text-sm text-white"
              >
                {formData.tipe_transaksi === 'toko' ? (
                  <>
                    <option value="pemasukan penjualan">Pemasukan Penjualan</option>
                    <option value="pemasukan jasa">Pemasukan Jasa</option>
                    <option value="pembelian aset">Pembelian Aset Toko</option>
                    <option value="pengeluaran operasional">Pengeluaran Operasional</option>
                  </>
                ) : (
                  <>
                    <option value="Pemasukan">Pemasukan Pribadi</option>
                    <option value="Pengeluaran">Pengeluaran Pribadi</option>
                    <option value="transfer">Transfer Antar Dompet</option>
                  </>
                )}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase ml-2">Tanggal</label>
              <input type="date" required value={formData.tanggal} onChange={e => setFormData({ ...formData, tanggal: e.target.value })} className="w-full bg-slate-800 border border-white/10 p-4 rounded-2xl text-sm mt-1 text-white outline-none" />
            </div>
          </div>

          {/* Keterangan */}
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase ml-2">Keterangan</label>
            <input required placeholder="Detail transaksi..." value={formData.keterangan} onChange={e => setFormData({ ...formData, keterangan: e.target.value })} className="w-full bg-slate-800 border border-white/10 p-4 rounded-2xl text-sm mt-1 text-white outline-none" />
          </div>

          {/* Sub Jenis Pribadi */}
          {formData.tipe_transaksi === 'pribadi' && formData.kategori !== 'transfer' && (
            <div className="animate-in fade-in duration-300">
              <label className="text-[10px] font-bold text-slate-500 uppercase ml-2">Sub Jenis {formData.kategori}</label>
              <select required value={formData.sub_kategori} onChange={e => setFormData({ ...formData, sub_kategori: e.target.value })} className="w-full bg-slate-800 border border-white/10 p-4 rounded-2xl outline-none mt-1 text-sm text-white">
                <option value="">-- Pilih Jenis --</option>
                {formData.kategori === 'Pemasukan' ? (
                  ['Gaji Guru', 'Hibah', 'Lainnya'].map(v => <option key={v} value={v}>{v}</option>)
                ) : (
                  ['Makanan Pokok', 'Cemilan', 'Tanggungan', 'Kebutuhan Sekunder', 'Tagihan'].map(v => <option key={v} value={v}>{v}</option>)
                )}
              </select>
            </div>
          )}

          {/* Alur Dompet (Logika Lock/Unlock) */}
          <div className="grid grid-cols-2 gap-3">
            {/* DARI (SUMBER) - TETAP ADA */}
            <div>
              <label className="text-[10px] font-bold text-rose-400 uppercase ml-2">Dari (Sumber)</label>
              <select
                disabled={formData.kategori.includes('pemasukan') || formData.kategori === 'Pemasukan'}
                required={!(formData.kategori.includes('pemasukan') || formData.kategori === 'Pemasukan')}
                value={formData.dari_wallet_id}
                onChange={e => setFormData({ ...formData, dari_wallet_id: e.target.value })}
                className="w-full bg-slate-800 border border-white/10 p-4 rounded-2xl text-sm mt-1 text-white outline-none disabled:opacity-50 disabled:bg-slate-900"
              >
                {formData.kategori.includes('pemasukan') || formData.kategori === 'Pemasukan' ? (
                  <option value="">Sumber Luar</option>
                ) : (
                  <>
                    <option value="">-- Pilih Sumber --</option>
                    {wallets.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </>
                )}
              </select>
            </div>

            {/* KE (TARGET) - DENGAN LOGIKA ASET TOKO */}
            <div>
              <label className="text-[10px] font-bold text-emerald-400 uppercase ml-2">Ke (Target)</label>
              <select
                // Unlock disabled jika pembelian aset agar data tersimpan ke Aset Toko
                disabled={(formData.kategori.includes('pengeluaran') || formData.kategori === 'Pengeluaran' || formData.kategori === 'pengeluaran operasional') && formData.kategori !== 'pembelian aset'}
                required
                value={formData.ke_wallet_id}
                onChange={e => setFormData({ ...formData, ke_wallet_id: e.target.value })}
                className="w-full bg-slate-800 border border-white/10 p-4 rounded-2xl text-sm mt-1 text-white outline-none disabled:opacity-50 disabled:bg-slate-900"
              >
                {formData.kategori === 'pembelian aset' ? (
                  <option value={asetWalletId}>{wallets.find(w => w.id === asetWalletId)?.name || "Aset Toko"}</option>
                ) : (formData.kategori.includes('pengeluaran') || formData.kategori === 'Pengeluaran' || formData.kategori === 'pengeluaran operasional') ? (
                  <option value="">Ke Luar (Otomatis)</option>
                ) : (
                  <>
                    <option value="">-- Pilih Target --</option>
                    {wallets.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Nominal Section */}
<div className="grid grid-cols-2 gap-3">
  {/* Kolom Kiri: Nominal Utama */}
  {/* Hapus 'Pengeluaran' dari sini agar dia jadi col-span-2 saat dipilih */}
  <div className={(formData.kategori === 'pemasukan penjualan' || formData.kategori === 'pemasukan jasa' || formData.kategori === 'transfer') ? 'col-span-1' : 'col-span-2'}>
    <label className="text-[10px] font-bold text-indigo-400 uppercase ml-2 flex justify-between">
      <span>
        {formData.kategori === 'transfer' ? 'Nominal Transfer' :
          formData.kategori.includes('pemasukan') || formData.kategori === 'Pemasukan' ? 'Nominal' :
            'Nominal'}
      </span>
      <span className="text-slate-500 font-black">IDR</span>
    </label>

    <div className="relative group">
      <input
        type="text"
        required
        placeholder="0"
        value={formatRupiah(formData.jumlah)}
        onChange={e => {
          const cleanValue = parseAngka(e.target.value);
          if (!isNaN(cleanValue)) {
            setFormData({ ...formData, jumlah: cleanValue });
          }
        }}
        className="w-full bg-slate-800 border border-white/10 p-4 rounded-2xl font-black mt-1 text-white outline-none text-xl focus:border-indigo-500 transition-all"
      />
    </div>

    {/* Suggestions hanya muncul di bawah input utama */}
    {formData.jumlah && formData.jumlah.length > 0 && formData.jumlah.length < 7 && (
      <div className="flex gap-2 mt-3 overflow-x-auto pb-2 no-scrollbar animate-in slide-in-from-top-1 duration-200">
        {[1, 10, 100, 1000].map(multiplier => {
          const suggestion = parseInt(formData.jumlah) * Math.pow(10, multiplier.toString().length - 1);
          if (suggestion > parseInt(formData.jumlah) && suggestion < 1000000000) {
            return (
              <button
                key={multiplier}
                type="button"
                onClick={() => setFormData({ ...formData, jumlah: suggestion.toString() })}
                className="bg-indigo-500/10 hover:bg-indigo-600 border border-indigo-500/20 hover:border-indigo-500 px-4 py-2 rounded-xl text-[11px] font-black text-indigo-400 hover:text-white transition-all whitespace-nowrap"
              >
                +{formatRupiah(suggestion)}
              </button>
            );
          }
          return null;
        })}
      </div>
    )}
  </div>

  {/* Kolom Kanan: Modal (HPP) ATAU Fee Admin Transfer */}
  {(formData.kategori === 'pemasukan penjualan' ||
    formData.kategori === 'pemasukan jasa' ||
    formData.kategori === 'transfer') && (
      <div className="animate-in fade-in slide-in-from-right-2 duration-300">
        <label className="text-[10px] font-bold text-rose-500 uppercase ml-2 flex justify-between">
          <span>
            {formData.kategori === 'transfer' ? 'Fee Admin' : 'Modal (HPP)'}
          </span>
          <span className="opacity-50 text-[8px]">Opsional</span>
        </label>
        <input
          type="text"
          placeholder="0"
          value={formatRupiah(formData.kategori === 'transfer' ? formData.fee_transfer : formData.harga_beli)}
          onChange={e => {
            const cleanValue = parseAngka(e.target.value);
            if (!isNaN(cleanValue)) {
              if (formData.kategori === 'transfer') {
                setFormData({ ...formData, fee_transfer: cleanValue });
              } else {
                setFormData({ ...formData, harga_beli: cleanValue });
              }
            }
          }}
          className="w-full bg-slate-800 border border-white/10 p-4 rounded-2xl mt-1 text-white outline-none font-bold focus:border-rose-500 transition-all text-lg"
        />
      </div>
    )}
</div>


          {/* FOTO NOTA / STRUK BELANJA (CLOUDINARY: Firefly/keuangan/catatan belanja) */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Camera size={14} className="text-cyan-400" />
                Foto Nota / Struk Belanja (Opsional)
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                firefly/catatan keuangan
              </span>
            </div>

            {formData.foto_url ? (
              <div className="flex items-center gap-3">
                <a
                  href={formData.foto_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-700"
                >
                  <img
                    src={formData.foto_url}
                    alt="Nota transaksi"
                    className="h-full w-full object-cover"
                  />
                </a>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-emerald-400">Foto tersimpan di Cloudinary</p>
                  <p className="text-[11px] text-slate-400 truncate">{formData.foto_url}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, foto_url: '' }))}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white"
                  aria-label="Hapus foto nota"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 bg-slate-900/70 px-4 py-3 text-xs font-semibold text-slate-300 hover:border-cyan-400 hover:text-cyan-300 transition-colors">
                {uploadingPhoto ? (
                  <>
                    <Loader2 size={15} className="animate-spin text-cyan-400" />
                    <span>Mengunggah ke Cloudinary...</span>
                  </>
                ) : (
                  <>
                    <Camera size={15} className="text-cyan-400" />
                    <span>Pilih / Ambil Foto Nota Belanja</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingPhoto}
                  onChange={(e) => handleReceiptUpload(e, false)}
                  className="hidden"
                />
              </label>
            )}
            </div>
          </div>
          )}

          {(showManualForm || batchItems.length >= 1) && (
            <button type="submit" disabled={uploadingPhoto || savingBatch} className="w-full bg-indigo-600 p-4 rounded-2xl font-black text-sm mt-4 uppercase tracking-widest shadow-xl shadow-indigo-600/20 active:scale-[0.98] transition-transform text-white disabled:opacity-50">
              {savingBatch
                ? 'Menyimpan...'
                : batchItems.length > 1
                ? `Simpan Semua (${batchItems.length} Transaksi)`
                : 'Simpan Transaksi'}
            </button>
          )}
        </form>
      </div>
    </div>
  );
};

export default TransactionModal;