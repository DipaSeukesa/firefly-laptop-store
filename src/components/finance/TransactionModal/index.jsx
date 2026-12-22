import React, { useState, useRef, useEffect } from 'react';
import { X, Pencil, ChevronDown } from 'lucide-react';
import {
  initSpeechRecognition,
  parseFinanceCommandWithGemini,
  parseFinanceReceiptWithGemini,
} from '../../../lib/gemini';
import {
  CLOUDINARY_CONFIG,
  fetchImageUrlAsBase64,
  uploadToCloudinary,
} from '../../../lib/cloudinary';
import { getSubcategoriesFor } from '../../../lib/financeCategories';
import AiAssistantSection from './AiAssistantSection';
import ReviewTableSection from './ReviewTableSection';
import ManualFormSection from './ManualFormSection';

const CLOUDINARY_FINANCE_FOLDER = CLOUDINARY_CONFIG.financeFolder;

const TransactionModal = ({
  showModal,
  setShowModal,
  formData,
  setFormData,
  handleSave,
  handleSaveBatch,
  wallets,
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
      missing.push({
        field: 'dari_wallet_id',
        question: 'Uangnya keluar dari dompet mana?',
        type: 'wallet',
      });
    }
    if ((isIncome || isTransfer) && !item.ke_wallet_id) {
      missing.push({
        field: 'ke_wallet_id',
        question: 'Uangnya masuk / disimpan di dompet mana?',
        type: 'wallet',
      });
    }
    if (getSubcategoriesFor(item.tipe_transaksi, item.kategori).length > 0 && !item.sub_kategori) {
      missing.push({
        field: 'sub_kategori',
        question: `Pilih sub-kategori untuk ${item.kategori}:`,
        type: 'sub_kategori',
      });
    }
    return missing;
  };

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
        onResult: (transcript) => setAiPrompt(transcript),
        onStatusChange: (status) => setIsListening(status === 'LISTENING'),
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
    const rawItems =
      Array.isArray(parsed.items) && parsed.items.length > 0 ? parsed.items : [parsed];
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
    setFormData((prev) => ({ ...prev, ...first }));
    setMissingQuestions(first.missingFields || []);

    const totalMissing = normalizedBatch.reduce(
      (sum, it) => sum + (it.missingFields?.length || 0),
      0
    );

    setAiStatus({
      type: 'success',
      text:
        normalizedBatch.length > 1
          ? `Terdeteksi ${normalizedBatch.length} transaksi terpisah (${provider}). Periksa tiap item pada Tabel Review di bawah.${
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
    setFormData((prev) => ({ ...prev, ...target }));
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
        setAiStatus({ type: 'error', text: err.message });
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
      const { url, compressedUrl } = await uploadToCloudinary(file, CLOUDINARY_FINANCE_FOLDER, {
        compress: true,
      });
      setFormData((prev) => ({ ...prev, foto_url: url }));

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
            setAiStatus({ type: 'error', text: aiErr.message });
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

  const asetWalletId = wallets.find((w) => w.name.toLowerCase().includes('aset'))?.id;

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

        <AiAssistantSection
          aiPrompt={aiPrompt}
          setAiPrompt={setAiPrompt}
          isListening={isListening}
          toggleListening={toggleListening}
          isMobileDevice={isMobileDevice}
          uploadingPhoto={uploadingPhoto}
          aiLoading={aiLoading}
          handleReceiptUpload={handleReceiptUpload}
          handleRunAI={handleRunAI}
          aiLogs={aiLogs}
          pendingPaidConfirm={pendingPaidConfirm}
          handleConfirmPaidFallback={handleConfirmPaidFallback}
          setPendingPaidConfirm={setPendingPaidConfirm}
          aiStatus={aiStatus}
          missingQuestions={missingQuestions}
          wallets={wallets}
          formData={formData}
          resolveQuestion={resolveQuestion}
        />

        <ReviewTableSection
          batchItems={batchItems}
          selectedBatchIdx={selectedBatchIdx}
          formData={formData}
          wallets={wallets}
          computeMissingForItem={computeMissingForItem}
          handleSelectBatchItem={handleSelectBatchItem}
          handleRemoveBatchItem={handleRemoveBatchItem}
          setShowManualForm={setShowManualForm}
        />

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
            <ManualFormSection
              formData={formData}
              setFormData={updateFormAndBatch}
              wallets={wallets}
              asetWalletId={asetWalletId}
              uploadingPhoto={uploadingPhoto}
              handleReceiptUpload={handleReceiptUpload}
            />
          )}

          {(showManualForm || batchItems.length >= 1) && (
            <button
              type="submit"
              disabled={uploadingPhoto || savingBatch}
              className="w-full bg-indigo-600 p-4 rounded-2xl font-black text-sm mt-4 uppercase tracking-widest shadow-xl shadow-indigo-600/20 active:scale-[0.98] transition-transform text-white disabled:opacity-50"
            >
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
