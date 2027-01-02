import React, { useState } from 'react';
import { ChevronDown, ChevronUp, PackageCheck, Truck } from 'lucide-react';
import PendingArrivalModal from './PendingArrivalModal';

const PendingDeliverySection = ({ pendingAssets = [], allAssets = [], onRefresh, onUpdateStatus }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [arrivalTarget, setArrivalTarget] = useState(null);

  if (pendingAssets.length === 0) return null;

  const totalPendingModal = pendingAssets.reduce(
    (sum, item) => sum + (Number(item.harga_modal) || 0) * (Number(item.qty) || 1),
    0
  );

  return (
    <div className="mb-6 rounded-2xl border border-amber-500/35 bg-amber-950/15 backdrop-blur-md overflow-hidden">
      <button
        type="button"
        onClick={() => setCollapsed((prev) => !prev)}
        className="w-full flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-amber-500/5 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
            <Truck size={16} />
          </div>
          <div>
            <h2 className="font-display text-sm font-bold text-amber-200">
              Sedang Dalam Pengiriman ({pendingAssets.length} Item)
            </h2>
            <p className="text-[11px] text-slate-400">
              Masuk hitungan Total Modal Aset (Rp {totalPendingModal.toLocaleString('id-ID')}),
              belum masuk stok fisik lab
            </p>
          </div>
        </div>
        <span className="text-slate-400">
          {collapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
        </span>
      </button>

      {!collapsed && (
        <div className="border-t border-amber-500/20 divide-y divide-slate-800/70">
          {pendingAssets.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-950/40"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {item.foto_url && (
                  <img
                    src={item.foto_url}
                    alt={item.nama_barang}
                    className="h-10 w-10 rounded-xl object-cover border border-slate-700 shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-bold text-slate-100 truncate">
                    {item.nama_barang}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400 mt-0.5">
                    <span>Qty: {item.qty || 1}</span>
                    <span>•</span>
                    <span className="text-emerald-300">
                      Rp {Number(item.harga_modal || 0).toLocaleString('id-ID')}
                    </span>
                    {item.tanggal_masuk && (
                      <>
                        <span>•</span>
                        <span>{item.tanggal_masuk}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <select
                  aria-label={`Ubah status ${item.nama_barang}`}
                  value={item.status_barang}
                  onChange={(e) => {
                    if (e.target.value === 'Tersedia') {
                      setArrivalTarget(item);
                    } else if (onUpdateStatus) {
                      onUpdateStatus(item.id, e.target.value);
                    }
                  }}
                  className="h-8 rounded-lg border border-amber-500/40 bg-slate-900 px-2 text-[11px] font-bold text-amber-300 focus:outline-none"
                >
                  <option value="Dalam Pengiriman">Dalam Pengiriman</option>
                  <option value="Tersedia">Sudah Sampai (Tersedia)</option>
                </select>

                <button
                  type="button"
                  onClick={() => setArrivalTarget(item)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-500 px-3 text-[11px] font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
                >
                  <PackageCheck size={13} />
                  <span>Konfirmasi Sampai</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <PendingArrivalModal
        isOpen={Boolean(arrivalTarget)}
        pendingAsset={arrivalTarget}
        existingAssets={allAssets}
        onClose={() => setArrivalTarget(null)}
        onCompleted={onRefresh}
      />
    </div>
  );
};

export default PendingDeliverySection;
