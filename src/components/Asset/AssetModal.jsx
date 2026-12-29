import React, { useState, useEffect, useMemo, useRef } from 'react';
import { X, Package, Layers, FileText, Check, Cpu, Loader2, Pencil, ChevronDown } from 'lucide-react';
import {
  initSpeechRecognition,
  parseAssetWithGemini,
  parseAssetReceiptWithGemini,
  computeMissingAssetFields,
} from '../../lib/gemini';
import {
  CLOUDINARY_CONFIG,
  fetchImageUrlAsBase64,
  uploadToCloudinary,
} from '../../lib/cloudinary';
import AssetAiSection from './modal/AssetAiSection';
import AssetReviewTable from './modal/AssetReviewTable';
import ModalDuplicateAlert from './modal/ModalDuplicateAlert';
import ModalPhotoSection from './modal/ModalPhotoSection';
import ModalSpecsEditor from './modal/ModalSpecsEditor';
import ModalLocationGenerator from './modal/ModalLocationGenerator';

const getTodayWitaDate = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar' }).format(new Date());

const AssetModal = ({
  isOpen,
  onClose,
  formData,
  setFormData,
  onSave,
  onSaveBatch,
  onIncrementStock,
  existingAssets = [],
  categoriesSuggest = [],
}) => {
  // --- STATE GENERATOR MATRIKS ALAMAT LAB ---
  const [selRak, setSelRak] = useState('');
  const [selWadah, setSelWadah] = useState('');
  const [selWadahNo, setSelWadahNo] = useState('');
  const [selCupType, setSelCupType] = useState('');
  const [selCupNo, setSelCupNo] = useState('');

  // --- STATE VOICE TO TEXT & AI ASSISTANT ---
  const [aiPrompt, setAiPrompt] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState({ type: '', text: '' });
  const [aiLogs, setAiLogs] = useState([]);
  const [pendingPaidConfirm, setPendingPaidConfirm] = useState(null);
  const [missingQuestions, setMissingQuestions] = useState([]);
  const [showManualForm, setShowManualForm] = useState(false);
  const recognitionRef = useRef(null);

  // --- STATE MULTI-ITEM BATCH ADDITION ---
  const [batchItems, setBatchItems] = useState([]);
  const [selectedBatchIdx, setSelectedBatchIdx] = useState(0);
  const [isSavingBatch, setIsSavingBatch] = useState(false);

  // --- STATE FOTO PRODUK (CLOUDINARY) ---
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const isMobileDevice =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  useEffect(() => {
    if (isOpen) {
      setShowManualForm(Boolean(formData.id));
    } else {
      if (recognitionRef.current && isListening) {
        try {
          recognitionRef.current.stop?.();
        } catch {
          // ignore
        }
        setIsListening(false);
      }
      setBatchItems([]);
      setSelectedBatchIdx(0);
      setMissingQuestions([]);
      setAiLogs([]);
      setPendingPaidConfirm(null);
      setShowManualForm(false);
    }
  }, [isOpen, formData.id, isListening]);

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
        onError: (err) => {
          setIsListening(false);
          setAiStatus({ type: 'error', text: err });
        },
      });
    }

    if (!recognitionRef.current) {
      setAiStatus({
        type: 'error',
        text: 'Browser tidak mendukung Speech Recognition. Gunakan Chrome/Edge atau ketik langsung.',
      });
      return;
    }

    try {
      recognitionRef.current.start(aiPrompt);
    } catch (err) {
      console.error('Failed to start speech:', err);
    }
  };

  const applyItemToForm = (item) => {
    if (!item) return;

    if (item.lokasi_penyimpanan) {
      if (item.lokasi_penyimpanan.includes('RK1')) setSelRak('RK1');
      else if (item.lokasi_penyimpanan.includes('RK2')) setSelRak('RK2');
      else if (item.lokasi_penyimpanan.includes('RK3')) setSelRak('RK3');
    }

    setFormData((prev) => {
      const mergedSpecs = {
        ...(prev.spesifikasi || {}),
        ...(item.spesifikasi || {}),
      };

      return {
        ...prev,
        nama_barang: item.nama_barang ?? prev.nama_barang,
        foto_url: item.foto_url || item.spesifikasi?.foto_url || prev.foto_url || '',
        kategori_layer: Number(item.kategori_layer) || prev.kategori_layer || 2,
        kategori_barang: item.kategori_barang ?? prev.kategori_barang ?? '',
        kondisi: item.kondisi || prev.kondisi || 'Bagus',
        status_barang: item.status_barang || prev.status_barang || 'Tersedia',
        qty: Math.max(1, Number(item.qty) || prev.qty || 1),
        satuan: item.satuan || prev.satuan || 'pcs',
        harga_modal:
          item.harga_modal !== undefined ? Number(item.harga_modal) : prev.harga_modal || 0,
        harga_jual_target:
          item.harga_jual_target !== undefined
            ? Number(item.harga_jual_target)
            : prev.harga_jual_target || 0,
        lokasi_penyimpanan: item.lokasi_penyimpanan ?? prev.lokasi_penyimpanan ?? '',
        kode_unit: item.kode_unit || prev.kode_unit || '',
        tanggal_masuk: item.tanggal_masuk || prev.tanggal_masuk || getTodayWitaDate(),
        sumber_perolehan: item.sumber_perolehan || prev.sumber_perolehan || 'input_awal',
        min_stok: Number(item.min_stok ?? prev.min_stok ?? 0),
        spesifikasi: mergedSpecs,
        catatan_teknis: item.catatan_teknis || prev.catatan_teknis || '',
        _aiHargaJualSuggested: Boolean(item._aiHargaJualSuggested),
        _aiSpekSuggested: Boolean(item._aiSpekSuggested),
        _locationConfirmed: Boolean(item._locationConfirmed),
      };
    });

    setMissingQuestions(computeMissingAssetFields(item));
  };

  const applyAiResult = (parsedData) => {
    const items =
      Array.isArray(parsedData?.items) && parsedData.items.length > 0
        ? parsedData.items
        : [parsedData];

    setBatchItems(items);
    setSelectedBatchIdx(0);
    applyItemToForm(items[0]);

    const firstMissing = computeMissingAssetFields(items[0]);
    const totalMissing = items.reduce(
      (sum, it) => sum + computeMissingAssetFields(it).length,
      0
    );
    const via = parsedData?.provider ? ` via ${parsedData.provider}` : '';

    if (items.length > 1) {
      setAiStatus({
        type: totalMissing > 0 ? 'warning' : 'success',
        text:
          totalMissing > 0
            ? `${items.length} aset terdeteksi${via}. Lengkapi data yang masih kosong (${totalMissing} poin) di bawah.`
            : `${items.length} aset siap disimpan${via}! Periksa tabel review lalu simpan.`,
      });
    } else {
      setAiStatus({
        type: firstMissing.length > 0 ? 'warning' : 'success',
        text:
          firstMissing.length > 0
            ? `${items[0].nama_barang || 'Aset'} terdeteksi${via}, tetapi ada ${firstMissing.length} data kosong.`
            : `${items[0].nama_barang} siap disimpan${via}!`,
      });
    }
  };

  const handleProcessAI = async (usePaidOnly = false) => {
    if (recognitionRef.current && isListening) {
      try {
        recognitionRef.current.stop?.();
      } catch {
        // ignore
      }
      setIsListening(false);
    }

    const query = aiPrompt.trim();
    if (!query) {
      setAiStatus({
        type: 'error',
        text: 'Ketik atau ucapkan nama barang/aset terlebih dahulu.',
      });
      return;
    }

    setAiLoading(true);
    setPendingPaidConfirm(null);
    if (!usePaidOnly) setAiLogs([]);
    setAiStatus({ type: '', text: '' });

    try {
      const parsedData = await parseAssetWithGemini(query, {
        usePaidOnly,
        onProgress: (entry) => setAiLogs((prev) => [...prev, entry]),
      });
      applyAiResult(parsedData);
    } catch (err) {
      if (err?.code === 'FREE_QUOTA_EXHAUSTED' && !usePaidOnly) {
        setPendingPaidConfirm({ mode: 'text', query });
        setAiStatus({
          type: 'warning',
          text: 'Semua akun Gemini gratis gagal. Konfirmasi di bawah untuk lanjut ke RelayRouter.',
        });
      } else {
        setAiStatus({ type: 'error', text: `Gagal memproses AI: ${err.message}` });
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handleAssetPhotoScan = async (file, usePaidOnly = false, existingUrl = '') => {
    if (!file && !existingUrl) return;
    setIsUploadingPhoto(true);
    setAiLoading(true);
    setPendingPaidConfirm(null);
    if (!usePaidOnly) setAiLogs([]);
    setAiStatus({ type: '', text: '' });

    try {
      let fotoUrl = existingUrl;
      if (!fotoUrl && file) {
        const uploaded = await uploadToCloudinary(file, CLOUDINARY_CONFIG.assetFolder);
        fotoUrl = uploaded.secureUrl;
        setFormData((prev) => ({ ...prev, foto_url: fotoUrl }));
      }

      const imageData = await fetchImageUrlAsBase64(fotoUrl);
      const parsedData = await parseAssetReceiptWithGemini(imageData, aiPrompt, {
        usePaidOnly,
        onProgress: (entry) => setAiLogs((prev) => [...prev, entry]),
      });

      const itemsWithPhoto = (parsedData.items || [parsedData]).map((it) => ({
        ...it,
        foto_url: it.foto_url || fotoUrl,
      }));
      applyAiResult({ ...parsedData, items: itemsWithPhoto });
    } catch (err) {
      if (err?.code === 'FREE_QUOTA_EXHAUSTED' && !usePaidOnly) {
        setPendingPaidConfirm({ mode: 'image', existingUrl: formData.foto_url });
        setAiStatus({
          type: 'warning',
          text: 'Semua akun Gemini gratis gagal scan foto. Konfirmasi RelayRouter di bawah.',
        });
      } else {
        setAiStatus({ type: 'error', text: `Gagal scan foto aset: ${err.message}` });
      }
    } finally {
      setIsUploadingPhoto(false);
      setAiLoading(false);
    }
  };

  const handleConfirmPaidFallback = async () => {
    if (!pendingPaidConfirm) return;
    const { mode, existingUrl } = pendingPaidConfirm;
    setPendingPaidConfirm(null);
    if (mode === 'image') {
      await handleAssetPhotoScan(null, true, existingUrl);
    } else {
      await handleProcessAI(true);
    }
  };

  const resolveQuestion = (field, value, extraFlags = {}) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value, ...extraFlags };
      if (batchItems.length > 0) {
        setBatchItems((prevBatch) =>
          prevBatch.map((it, idx) =>
            idx === selectedBatchIdx
              ? { ...it, ...next, missingFields: computeMissingAssetFields(next) }
              : it
          )
        );
      }
      setMissingQuestions(computeMissingAssetFields(next));
      return next;
    });
  };

  const handleConfirmAiPrice = (_accepted, overrideVal = null) => {
    setFormData((prev) => {
      const next = {
        ...prev,
        ...(overrideVal !== null ? { harga_jual_target: overrideVal } : {}),
        _aiHargaJualSuggested: false,
      };
      if (batchItems.length > 0) {
        setBatchItems((prevBatch) =>
          prevBatch.map((it, idx) => (idx === selectedBatchIdx ? { ...it, ...next } : it))
        );
      }
      return next;
    });
  };

  const handleConfirmAiSpecs = () => {
    setFormData((prev) => {
      const next = { ...prev, _aiSpekSuggested: false };
      if (batchItems.length > 0) {
        setBatchItems((prevBatch) =>
          prevBatch.map((it, idx) => (idx === selectedBatchIdx ? { ...it, ...next } : it))
        );
      }
      return next;
    });
  };

  const handleSelectBatchItem = (nextIdx) => {
    if (selectedBatchIdx >= 0 && selectedBatchIdx < batchItems.length) {
      setBatchItems((prev) =>
        prev.map((bItem, idx) =>
          idx === selectedBatchIdx
            ? { ...bItem, ...formData, missingFields: computeMissingAssetFields(formData) }
            : bItem
        )
      );
    }
    setSelectedBatchIdx(nextIdx);
    applyItemToForm(batchItems[nextIdx]);
  };

  const handleRemoveBatchItem = (removeIdx) => {
    const nextList = batchItems.filter((_, idx) => idx !== removeIdx);
    setBatchItems(nextList);
    if (nextList.length === 0) {
      setSelectedBatchIdx(0);
      setMissingQuestions([]);
      return;
    }
    const nextIdx = Math.min(selectedBatchIdx, nextList.length - 1);
    setSelectedBatchIdx(nextIdx);
    applyItemToForm(nextList[nextIdx]);
  };

  const handleToggleMergeStock = (idx, targetAsset) => {
    const mergePatch = targetAsset
      ? {
          _incrementExistingId: targetAsset.id,
          kode_unit: targetAsset.kode_unit || '',
          lokasi_penyimpanan: targetAsset.lokasi_penyimpanan || '',
          _locationConfirmed: true,
        }
      : {
          _incrementExistingId: null,
        };

    setBatchItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, ...mergePatch } : it))
    );
    if (idx === selectedBatchIdx) {
      setFormData((prev) => {
        const next = { ...prev, ...mergePatch };
        setMissingQuestions(computeMissingAssetFields(next));
        return next;
      });
    }
  };

  const handleFotoChange = (url) => {
    const cleanUrl = url ? url.trim() : '';
    setFormData((prev) => ({ ...prev, foto_url: cleanUrl }));
    if (batchItems.length > 0 && selectedBatchIdx >= 0) {
      setBatchItems((prev) =>
        prev.map((item, idx) =>
          idx === selectedBatchIdx
            ? {
                ...item,
                foto_url: cleanUrl,
                spesifikasi: { ...(item.spesifikasi || {}), foto_url: cleanUrl },
              }
            : item
        )
      );
    }
  };

  const handleApplyPhotoToAllBatch = (url) => {
    const cleanUrl = url ? url.trim() : '';
    setFormData((prev) => ({ ...prev, foto_url: cleanUrl }));
    if (batchItems.length > 0) {
      setBatchItems((prev) =>
        prev.map((item) => ({
          ...item,
          foto_url: cleanUrl,
          spesifikasi: { ...(item.spesifikasi || {}), foto_url: cleanUrl },
        }))
      );
    }
  };

  const handleSaveAllBatch = async (customItems = null) => {
    const listToSave =
      Array.isArray(customItems) && customItems.length > 0 ? customItems : batchItems;
    if (!onSaveBatch || listToSave.length === 0) return;
    setIsSavingBatch(true);
    try {
      const cleanList = listToSave.map((item) => ({
        ...item,
        foto_url: item.foto_url || item.spesifikasi?.foto_url || null,
      }));
      const ok = await onSaveBatch(cleanList);
      if (ok) {
        setBatchItems([]);
      }
    } catch (err) {
      console.error('Error batch save:', err);
    } finally {
      setIsSavingBatch(false);
    }
  };

  const handleFormSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (batchItems.length > 1) {
      const syncedBatch = batchItems.map((item, idx) =>
        idx === selectedBatchIdx ? { ...item, ...formData } : item
      );
      await handleSaveAllBatch(syncedBatch);
    } else {
      await onSave(e);
    }
  };

  const duplicateMatch = useMemo(() => {
    if (!formData.nama_barang || formData.kategori_layer === 1) return null;
    const cleanInputName = formData.nama_barang.trim().toLowerCase();
    const cleanPartNo = (formData.spesifikasi?.part_number || '').trim().toLowerCase();

    return existingAssets.find((a) => {
      if (a.kategori_layer === 1) return false;
      if (formData.id && a.id === formData.id) return false;
      const aName = (a.nama_barang || '').trim().toLowerCase();
      const aPartNo = (a.spesifikasi?.part_number || '').trim().toLowerCase();
      if (cleanPartNo && aPartNo && cleanPartNo === aPartNo) return true;
      if (cleanInputName && aName === cleanInputName) return true;
      return false;
    });
  }, [formData.nama_barang, formData.spesifikasi, formData.kategori_layer, formData.id, existingAssets]);

  useEffect(() => {
    let generatedAddress = '';
    if (selRak) generatedAddress += selRak;
    if (selWadah && selWadahNo) {
      generatedAddress += (generatedAddress ? '-' : '') + `${selWadah}${selWadahNo}`;
    }
    if (selCupType && selCupNo) {
      generatedAddress += (generatedAddress ? '-' : '') + `${selCupType}${selCupNo}`;
    }
    if (generatedAddress) {
      setFormData((prev) => ({ ...prev, lokasi_penyimpanan: generatedAddress }));
    }
  }, [selRak, selWadah, selWadahNo, selCupType, selCupNo, setFormData]);

  useEffect(() => {
    if (formData.id) return;
    if (formData.kategori_layer === 1) {
      const laptopAssets = existingAssets.filter(
        (asset) => asset.kode_unit && asset.kode_unit.startsWith('L-')
      );
      let maxNumber = 0;
      laptopAssets.forEach((asset) => {
        const numPart = parseInt(asset.kode_unit.replace('L-', ''), 10);
        if (!isNaN(numPart) && numPart > maxNumber) maxNumber = numPart;
      });
      const nextCode = `L-${String(maxNumber + 1 + selectedBatchIdx).padStart(3, '0')}`;
      setFormData((prev) => (prev.kode_unit === nextCode ? prev : { ...prev, kode_unit: nextCode }));
    } else if (formData.kategori_layer === 2) {
      // Kode SKU unik anti-tabrakan (tidak bergantung pada posisi rak/box)
      const l2Assets = existingAssets.filter(
        (asset) => asset.kode_unit && asset.kode_unit.startsWith('L2-')
      );
      let maxNumber = 0;
      l2Assets.forEach((asset) => {
        const numPart = parseInt(asset.kode_unit.replace('L2-', ''), 10);
        if (!isNaN(numPart) && numPart > maxNumber) maxNumber = numPart;
      });
      const nextCode = `L2-${String(maxNumber + 1 + selectedBatchIdx).padStart(3, '0')}`;
      setFormData((prev) => (prev.kode_unit === nextCode ? prev : { ...prev, kode_unit: nextCode }));
    } else if (formData.kategori_layer === 3) {
      setFormData((prev) => (prev.kode_unit === '' ? prev : { ...prev, kode_unit: '' }));
    }
  }, [formData.id, formData.kategori_layer, selectedBatchIdx, existingAssets, setFormData]);

  if (!isOpen) return null;

  const resetMatrixLocation = () => {
    setSelRak('');
    setSelWadah('');
    setSelWadahNo('');
    setSelCupType('');
    setSelCupNo('');
    setFormData((prev) => ({ ...prev, lokasi_penyimpanan: '', kode_unit: '' }));
  };

  const qty = Number(formData.qty) || 1;
  const modal = Number(formData.harga_modal) || 0;
  const target = Number(formData.harga_jual_target) || 0;
  const totalModal = modal * qty;
  const totalTarget = target * qty;
  const profitMargin = totalTarget - totalModal;
  const profitPercent = totalModal > 0 ? Math.round((profitMargin / totalModal) * 100) : 0;

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-3xl p-5 sm:p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 my-auto max-h-[92vh] flex flex-col">
        {/* HEADER MODAL */}
        <div className="flex justify-between items-center pb-4 mb-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Package size={20} />
            </div>
            <div>
              <h3 className="font-bold text-white text-base sm:text-lg">
                {formData.id ? 'Edit / Perbarui Aset' : 'Registrasi Aset (Stok Awal)'}
              </h3>
              <p className="text-xs text-slate-400">
                Input cepat via AI / foto, lalu tinjau di tabel review sebelum simpan
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="p-2 text-slate-400 hover:text-white rounded-xl bg-slate-800 hover:bg-slate-700 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* FORM CONTENT */}
        <form onSubmit={handleFormSubmit} className="space-y-4 overflow-y-auto pr-1">
          {/* 1. AI ASSISTANT + KONFIRMASI DATA KOSONG */}
          {!formData.id && (
            <AssetAiSection
              aiPrompt={aiPrompt}
              setAiPrompt={setAiPrompt}
              isListening={isListening}
              toggleListening={toggleListening}
              isMobileDevice={isMobileDevice}
              uploadingPhoto={isUploadingPhoto}
              aiLoading={aiLoading}
              handleAssetPhotoScan={handleAssetPhotoScan}
              handleProcessAI={() => handleProcessAI(false)}
              aiLogs={aiLogs}
              pendingPaidConfirm={pendingPaidConfirm}
              handleConfirmPaidFallback={handleConfirmPaidFallback}
              setPendingPaidConfirm={setPendingPaidConfirm}
              aiStatus={aiStatus}
              missingQuestions={missingQuestions}
              formData={formData}
              categoriesSuggest={categoriesSuggest}
              resolveQuestion={resolveQuestion}
              onConfirmAiPrice={handleConfirmAiPrice}
              onConfirmAiSpecs={handleConfirmAiSpecs}
              onOpenManualEdit={() => setShowManualForm(true)}
            />
          )}

          {/* 2. TABEL REVIEW AI */}
          <AssetReviewTable
            batchItems={batchItems}
            selectedBatchIdx={selectedBatchIdx}
            formData={formData}
            existingAssets={existingAssets}
            computeMissingForItem={computeMissingAssetFields}
            handleSelectBatchItem={handleSelectBatchItem}
            handleRemoveBatchItem={handleRemoveBatchItem}
            onToggleMergeStock={handleToggleMergeStock}
            setShowManualForm={setShowManualForm}
          />

          {/* 3. TOGGLE FORM MANUAL (TERSEMBUNYI SECARA DEFAULT SAAT TAMBAH BARU) */}
          {!formData.id && (
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowManualForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-cyan-400 hover:text-cyan-300 transition-colors"
              >
                <Pencil size={13} />
                <span>{showManualForm ? 'Sembunyikan Form Manual' : 'Edit / Input Manual'}</span>
                <ChevronDown
                  size={14}
                  className={`transition-transform ${showManualForm ? 'rotate-180' : ''}`}
                />
              </button>
            </div>
          )}

          {/* 4. FORM MANUAL LENGKAP */}
          {showManualForm && (
            <div className="space-y-4 pt-1">
              <ModalDuplicateAlert
                duplicateMatch={duplicateMatch}
                qty={formData.qty}
                onIncrementStock={onIncrementStock}
                onClose={onClose}
              />

              <ModalPhotoSection
                fotoUrl={formData.foto_url}
                onFotoChange={handleFotoChange}
                namaBarang={formData.nama_barang}
                isUploadingPhoto={isUploadingPhoto}
                setIsUploadingPhoto={setIsUploadingPhoto}
                batchItems={batchItems}
                selectedBatchIdx={selectedBatchIdx}
                onSelectBatchIdx={(newIdx) => handleSelectBatchItem(newIdx)}
                onApplyPhotoToAllBatch={handleApplyPhotoToAllBatch}
              />

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                  Nama Barang / Unit <span className="text-rose-500">*</span>
                </label>
                <input
                  required
                  placeholder="Contoh: Lenovo 90W AC Adapter (ADLX90NCC2A)"
                  className="w-full bg-slate-950/80 border border-slate-800 focus:border-cyan-500 rounded-xl p-3 text-sm text-white placeholder-slate-500 outline-none transition-colors"
                  value={formData.nama_barang || ''}
                  onChange={(e) => setFormData({ ...formData, nama_barang: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5 flex items-center gap-1.5">
                  <Layers size={14} className="text-cyan-400" />
                  Klasifikasi & Arus Perputaran
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 1, title: 'L1: Utama', desc: 'Laptop / Gadget', sub: 'Perputaran Cepat' },
                    { id: 2, title: 'L2: Stok', desc: 'Sensor / Part', sub: 'Simpanan Lab' },
                    { id: 3, title: 'L3: Tools', desc: 'Alat / Solder', sub: 'Alat Kerja' },
                  ].map((level) => (
                    <button
                      key={level.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, kategori_layer: level.id })}
                      className={`p-2.5 rounded-xl border text-center flex flex-col items-center justify-center transition-all ${
                        formData.kategori_layer === level.id
                          ? 'bg-cyan-950/60 border-cyan-500 text-cyan-300 shadow-md ring-1 ring-cyan-500/30'
                          : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-xs font-bold">{level.title}</span>
                      <span className="text-[11px] text-slate-300 font-medium mt-0.5">{level.desc}</span>
                      <span className="text-[10px] text-slate-500 font-normal mt-0.5">{level.sub}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                    Kategori Komponen
                  </label>
                  <input
                    type="text"
                    list="category-suggestions"
                    value={formData.kategori_barang || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, kategori_barang: e.target.value }))
                    }
                    placeholder="Pilih atau ketik kategori..."
                    className="w-full bg-slate-950/80 border border-slate-800 focus:border-cyan-500 rounded-xl p-3 text-sm text-white placeholder-slate-500 outline-none transition-colors"
                  />
                  <datalist id="category-suggestions">
                    {categoriesSuggest.map((category, index) => (
                      <option key={index} value={category} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5 flex items-center gap-1">
                    <Cpu size={12} className="text-cyan-400" />
                    Kode Identitas Unit
                  </label>
                  <input
                    key={`kode-unit-layer-${formData.kategori_layer || 1}`}
                    placeholder={
                      formData.kategori_layer === 3 ? 'Tidak perlu kode (TOOLS)' : 'Kode otomatis...'
                    }
                    readOnly={formData.kategori_layer === 1 || formData.kategori_layer === 2}
                    className={`w-full p-3 rounded-xl border text-sm font-mono tracking-wider outline-none transition-colors ${
                      formData.kategori_layer === 3
                        ? 'bg-slate-950/40 border-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-slate-950/80 border-slate-800 text-cyan-400 focus:border-cyan-500'
                    }`}
                    value={formData.kode_unit || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, kode_unit: e.target.value.toUpperCase() })
                    }
                  />
                </div>
              </div>

              <ModalSpecsEditor
                spesifikasi={formData.spesifikasi || {}}
                onUpdateSpecs={(newSpecs) =>
                  setFormData((prev) => ({ ...prev, spesifikasi: newSpecs }))
                }
              />

              {/* KUANTITAS, SATUAN & FINANSIAL */}
              <div className="p-3.5 rounded-2xl bg-slate-950/50 border border-slate-800 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1">
                      Qty <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={formData.qty}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          qty: Math.max(1, parseInt(e.target.value, 10) || 1),
                        }))
                      }
                      className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-xl p-2.5 text-sm text-white font-mono outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1">
                      Satuan
                    </label>
                    <select
                      value={formData.satuan || 'pcs'}
                      onChange={(e) => setFormData((prev) => ({ ...prev, satuan: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-xl p-2.5 text-sm text-white outline-none"
                    >
                      <option value="pcs">pcs</option>
                      <option value="unit">unit</option>
                      <option value="set">set</option>
                      <option value="ml">ml</option>
                      <option value="gram">gram</option>
                      <option value="meter">meter</option>
                      <option value="roll">roll</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1">
                      Modal / Unit
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-xl p-2.5 text-sm font-mono text-emerald-400 outline-none"
                      value={formData.harga_modal || ''}
                      onChange={(e) => setFormData({ ...formData, harga_modal: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1">
                      Target Jual
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-xl p-2.5 text-sm font-mono text-cyan-400 outline-none"
                      value={formData.harga_jual_target || ''}
                      onChange={(e) =>
                        setFormData({ ...formData, harga_jual_target: e.target.value })
                      }
                    />
                  </div>
                </div>

                {modal > 0 && (
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80 flex flex-wrap items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">
                      Total Modal ({qty} {formData.satuan || 'pcs'}):{' '}
                      <strong className="text-emerald-400">
                        Rp {totalModal.toLocaleString('id-ID')}
                      </strong>
                    </span>
                    {target > 0 && (
                      <span
                        className={`font-bold ${
                          profitMargin >= 0 ? 'text-cyan-400' : 'text-rose-400'
                        }`}
                      >
                        Estimasi Margin:{' '}
                        {profitMargin >= 0
                          ? `+Rp ${profitMargin.toLocaleString('id-ID')} (+${profitPercent}%)`
                          : `-Rp ${Math.abs(profitMargin).toLocaleString('id-ID')}`}
                      </span>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1">
                      Tanggal Masuk
                    </label>
                    <input
                      type="date"
                      value={formData.tanggal_masuk || getTodayWitaDate()}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, tanggal_masuk: e.target.value }))
                      }
                      className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-xl p-2 text-xs text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1">
                      Sumber Perolehan
                    </label>
                    <select
                      value={formData.sumber_perolehan || 'input_awal'}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, sumber_perolehan: e.target.value }))
                      }
                      className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-xl p-2 text-xs text-white outline-none"
                    >
                      <option value="input_awal">Stok Awal (Sudah Ada)</option>
                      <option value="pembelian_finance">Pembelian Finance</option>
                      <option value="kanibalan">Kanibalan / Servis</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1">
                      Min. Stok Alert
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.min_stok ?? 0}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          min_stok: Math.max(0, parseInt(e.target.value, 10) || 0),
                        }))
                      }
                      className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-xl p-2 text-xs font-mono text-white outline-none"
                    />
                  </div>
                </div>
              </div>

              <ModalLocationGenerator
                lokasiPenyimpanan={formData.lokasi_penyimpanan}
                onLocationChange={(val) =>
                  setFormData((prev) => ({ ...prev, lokasi_penyimpanan: val }))
                }
                selRak={selRak}
                setSelRak={setSelRak}
                selWadah={selWadah}
                setSelWadah={setSelWadah}
                selWadahNo={selWadahNo}
                setSelWadahNo={setSelWadahNo}
                selCupType={selCupType}
                setSelCupType={setSelCupType}
                selCupNo={selCupNo}
                setSelCupNo={setSelCupNo}
                onResetLocation={resetMatrixLocation}
              />

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                  Kondisi Fisik Barang
                </label>
                <select
                  value={formData.kondisi || 'Bagus'}
                  onChange={(e) => setFormData({ ...formData, kondisi: e.target.value })}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-sm text-white outline-none focus:border-cyan-500 mb-3"
                >
                  <option value="Bagus">Bagus / Siap Pakai</option>
                  <option value="Servis">Butuh Servis / Perbaikan</option>
                  <option value="Part Rusak">Bekas / Part Rusak</option>
                  <option value="Suku Cadang">Suku Cadang</option>
                </select>

                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5 flex items-center gap-1.5">
                  <FileText size={13} className="text-cyan-400" />
                  Catatan Teknis / Deskripsi Spesifikasi
                </label>
                <textarea
                  placeholder="Tulis spesifikasi, kelengkapan, pin layout, nomor seri fisik..."
                  className="w-full bg-slate-950/80 border border-slate-800 focus:border-cyan-500 rounded-xl p-3 text-xs text-slate-300 min-h-[70px] outline-none transition-colors"
                  value={formData.catatan_teknis || ''}
                  onChange={(e) => setFormData({ ...formData, catatan_teknis: e.target.value })}
                />
              </div>
            </div>
          )}

          {/* 5. SUBMIT BUTTON */}
          {(showManualForm || batchItems.length > 0 || formData.nama_barang) && (
            <div className="pt-2">
              {batchItems.length > 1 ? (
                <div className="space-y-2">
                  <button
                    type="submit"
                    disabled={isSavingBatch}
                    className="w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-bold py-3.5 px-4 rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSavingBatch ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Check size={16} strokeWidth={2.5} />
                    )}
                    <span>Simpan Semua ({batchItems.length}) Aset ke Gudang</span>
                  </button>

                  <button
                    type="button"
                    onClick={onSave}
                    className="w-full py-1 text-center text-[11px] text-slate-400 hover:text-white transition-colors"
                  >
                    Atau hanya simpan 1 item ({formData.nama_barang ? `"${formData.nama_barang.slice(0, 25)}..."` : 'aktif'}) ini saja
                  </button>
                </div>
              ) : (
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white font-bold py-3.5 px-4 rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg shadow-cyan-950/50 flex items-center justify-center gap-2"
                >
                  <Check size={16} />
                  <span>Simpan & Amankan ke Gudang</span>
                </button>
              )}
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default AssetModal;
