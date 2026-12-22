import React from 'react';
import { ArrowRight, Pencil, X } from 'lucide-react';

const ReviewTableSection = ({
  batchItems,
  selectedBatchIdx,
  formData,
  wallets,
  computeMissingForItem,
  handleSelectBatchItem,
  handleRemoveBatchItem,
  setShowManualForm,
}) => {
  if (!batchItems || batchItems.length === 0) return null;

  const getWalletLabel = (walletId, fallbackText) => {
    if (!walletId) return fallbackText;
    return wallets.find((w) => String(w.id) === String(walletId))?.name || fallbackText;
  };

  return (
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
          const missingCount = computeMissingForItem(displayItem).length;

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

                  {/* Label Lengkap */}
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
  );
};

export default ReviewTableSection;
