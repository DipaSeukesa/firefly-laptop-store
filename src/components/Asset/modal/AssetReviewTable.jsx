import React from 'react';
import { GitMerge, MapPin, Pencil, X } from 'lucide-react';
import { findSimilarAssetMatch } from './assetMatcher';

const LAYER_LABELS = {
  1: { text: 'L1 • Laptop', cls: 'bg-indigo-500/20 text-indigo-300' },
  2: { text: 'L2 • Sparepart/Bahan', cls: 'bg-cyan-500/20 text-cyan-300' },
  3: { text: 'L3 • Tools', cls: 'bg-amber-500/20 text-amber-300' },
};

const AssetReviewTable = ({
  batchItems,
  selectedBatchIdx,
  formData,
  existingAssets = [],
  computeMissingForItem,
  handleSelectBatchItem,
  handleRemoveBatchItem,
  onToggleMergeStock,
  setShowManualForm,
}) => {
  if (!batchItems || batchItems.length === 0) return null;

  return (
    <div className="mb-5 rounded-2xl border border-cyan-500/35 bg-slate-950/85 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs font-bold text-cyan-300 uppercase tracking-wider">
          Tabel Review AI ({batchItems.length} Aset)
        </span>
        <span className="text-[11px] text-slate-400">
          Periksa layer, modal, satuan & lokasi sebelum simpan
        </span>
      </div>

      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
        {batchItems.map((item, idx) => {
          const isSelected = idx === selectedBatchIdx;
          const displayItem = isSelected ? formData : item;
          const missingCount = computeMissingForItem(displayItem).length;
          const layerInfo = LAYER_LABELS[Number(displayItem.kategori_layer)] || LAYER_LABELS[2];

          const match = findSimilarAssetMatch(displayItem, existingAssets);
          const isExplicitMerge = Boolean(displayItem._incrementExistingId);
          const isExactMerge = match?.matchType === 'exact';
          const isSimilarCandidate = !isExplicitMerge && match?.matchType === 'similar';
          const matchedAsset = isExplicitMerge
            ? existingAssets.find((a) => a.id === displayItem._incrementExistingId) || match?.asset
            : match?.asset;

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
                      {displayItem.nama_barang || '(Tanpa nama barang)'}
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
                    {(isExplicitMerge || isExactMerge) && matchedAsset && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                        <GitMerge size={10} />
                        +Stok ke {matchedAsset.kode_unit || 'aset lama'}
                      </span>
                    )}
                  </div>

                  {isSimilarCandidate && matchedAsset && (
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[10px]">
                      <span className="text-amber-200">
                        Mirip stok lama:{' '}
                        <strong className="font-mono text-amber-300">
                          {matchedAsset.kode_unit || 'L2'}
                        </strong>{' '}
                        • {matchedAsset.nama_barang} (stok: {matchedAsset.qty || 0})
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleMergeStock?.(idx, matchedAsset)}
                        className="rounded-md bg-emerald-500 px-2 py-0.5 font-bold text-slate-950 hover:bg-emerald-400"
                      >
                        + Gabung Stok
                      </button>
                    </div>
                  )}

                  {isExplicitMerge && (
                    <div className="mt-1">
                      <button
                        type="button"
                        onClick={() => onToggleMergeStock?.(idx, null)}
                        className="text-[10px] font-semibold text-slate-400 hover:text-cyan-300 underline"
                      >
                        Batal gabung (simpan sebagai varian SKU baru)
                      </button>
                    </div>
                  )}

                  {/* Metadata Ringkas */}
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className={`rounded px-1.5 py-0.5 font-bold ${layerInfo.cls}`}>
                      {layerInfo.text}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-semibold ${
                        displayItem.kategori_barang
                          ? 'bg-slate-800 text-slate-200'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {displayItem.kategori_barang || '⚠️ Pilih Kategori'}
                    </span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">
                      {displayItem.qty || 1} {displayItem.satuan || 'pcs'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono ${
                        displayItem.lokasi_penyimpanan
                          ? 'bg-slate-800 text-cyan-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      <MapPin size={10} />
                      {displayItem.lokasi_penyimpanan || '⚠️ Pilih Lokasi'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="text-right mr-1">
                    <div
                      className={`font-mono text-xs font-bold ${
                        Number(displayItem.harga_modal) > 0
                          ? 'text-emerald-400'
                          : 'text-amber-300'
                      }`}
                    >
                      {Number(displayItem.harga_modal) > 0
                        ? `Rp ${Number(displayItem.harga_modal).toLocaleString('id-ID')}`
                        : '⚠️ Isi Modal'}
                    </div>
                    {Number(displayItem.harga_jual_target) > 0 && (
                      <div className="font-mono text-[10px] text-slate-400">
                        Jual Rp {Number(displayItem.harga_jual_target).toLocaleString('id-ID')}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      handleSelectBatchItem(idx);
                      setShowManualForm(true);
                    }}
                    title="Edit detail aset ini"
                    className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
                  >
                    <Pencil size={12} />
                  </button>
                  {batchItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveBatchItem(idx)}
                      title="Hapus dari daftar"
                      className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-rose-400 hover:border-rose-500"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AssetReviewTable;
