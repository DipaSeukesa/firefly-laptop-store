import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Plus,
  Search,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import IconHint from '../IconHint';
import { formatRupiah, resolveToolStatus } from './projectConstants';

const ProjectToolsSection = ({ tools = [], assets = [], onAddTool, onRemoveTool }) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [toolName, setToolName] = useState('');
  const [selectedAssetId, setSelectedAssetId] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [toolQty, setToolQty] = useState(1);
  const [toolEstCost, setToolEstCost] = useState(0);
  const [saving, setSaving] = useState(false);
  const comboRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (comboRef.current && !comboRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const suggestions = useMemo(() => {
    const q = toolName.trim().toLowerCase();
    const filtered = q
      ? assets.filter(
          (a) =>
            (a.nama_barang || '').toLowerCase().includes(q) ||
            (a.kode_unit || '').toLowerCase().includes(q)
        )
      : assets;
    return filtered.slice(0, 7);
  }, [assets, toolName]);

  const handlePickAsset = (asset) => {
    setSelectedAssetId(asset.id);
    setToolName(asset.nama_barang);
    setToolEstCost(Number(asset.harga_modal) || 0);
    setShowSuggestions(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = toolName.trim();
    if (!cleanName || saving) return;

    const matchedAsset =
      (selectedAssetId && assets.find((a) => String(a.id) === String(selectedAssetId))) ||
      assets.find((a) => (a.nama_barang || '').toLowerCase() === cleanName.toLowerCase());

    setSaving(true);
    try {
      await onAddTool({
        assetId: matchedAsset ? matchedAsset.id : null,
        name: matchedAsset ? matchedAsset.nama_barang : cleanName,
        qtyNeeded: Math.max(1, Number(toolQty) || 1),
        estCost: Number(toolEstCost) || (matchedAsset ? Number(matchedAsset.harga_modal) || 0 : 0),
      });
      setToolName('');
      setSelectedAssetId(null);
      setToolQty(1);
      setToolEstCost(0);
      setShowSuggestions(false);
      setShowAddForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="lg:rounded-3xl lg:border lg:border-slate-800 lg:bg-slate-900/80 lg:p-5 lg:backdrop-blur-xl pt-2 lg:pt-5 border-t border-slate-800/60">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-sm sm:text-base font-bold text-slate-50 flex items-center gap-2">
          <Wrench size={17} className="text-cyan-400 shrink-0" />
          <span>Alat &amp; Bahan ({tools.length})</span>
        </h3>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
            showAddForm
              ? 'border border-slate-700 bg-slate-950 text-slate-300 hover:text-white'
              : 'bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500 hover:text-slate-950'
          }`}
        >
          {showAddForm ? (
            <>
              <X size={14} />
              <span>Tutup</span>
            </>
          ) : (
            <>
              <Plus size={14} />
              <span>Tambah Alat &amp; Bahan</span>
            </>
          )}
        </button>
      </div>

      {/* Form Tambah Alat & Bahan Dinamis (Disembunyikan default, ketik untuk rekomendasi aset) */}
      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-12 rounded-2xl border border-slate-800 bg-slate-950/75 p-3"
        >
          <div className="relative sm:col-span-7" ref={comboRef}>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              required
              aria-label="Ketik nama alat atau bahan"
              value={toolName}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                setToolName(e.target.value);
                setSelectedAssetId(null);
                setShowSuggestions(true);
              }}
              placeholder="Ketik nama alat/bahan (rekomendasi otomatis dari Aset)..."
              className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-8 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            />
            {toolName && (
              <button
                type="button"
                onClick={() => {
                  setToolName('');
                  setSelectedAssetId(null);
                  setToolEstCost(0);
                }}
                aria-label="Bersihkan nama alat"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-100"
              >
                <X size={13} />
              </button>
            )}

            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 max-h-52 overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 shadow-2xl z-50 divide-y divide-slate-800/70">
                {suggestions.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => handlePickAsset(asset)}
                    className="w-full text-left px-3 py-2 hover:bg-cyan-500/10 transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-100 truncate">
                        {asset.nama_barang}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {asset.lokasi_penyimpanan || 'Lab'} • Modal:{' '}
                        {formatRupiah(asset.harga_modal || 0)}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                        Number(asset.qty) > 0
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      Stok {asset.qty || 0}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:col-span-3">
            <input
              type="number"
              min="1"
              aria-label="Jumlah dibutuhkan"
              value={toolQty}
              onChange={(e) => setToolQty(e.target.value)}
              placeholder="Qty"
              className="h-10 rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100 text-center"
            />

            <input
              type="number"
              min="0"
              aria-label="Estimasi harga satuan"
              value={toolEstCost}
              onChange={(e) => setToolEstCost(e.target.value)}
              placeholder="Est. Harga"
              className="h-10 rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="sm:col-span-2 h-10 rounded-xl bg-cyan-500 px-3 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-cyan-400 disabled:opacity-50"
          >
            <Plus size={15} />
            <span>{saving ? '...' : 'Simpan'}</span>
          </button>
        </form>
      )}

      <div className="mt-3.5 space-y-2.5">
        {tools.length === 0 ? (
          <p className="text-xs text-slate-400 py-2">
            Belum ada daftar alat/bahan. Klik &quot;Tambah Alat &amp; Bahan&quot; untuk
            menambahkan.
          </p>
        ) : (
          tools.map((tool) => {
            const status = resolveToolStatus(tool, assets);
            return (
              <div
                key={tool.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/75 px-3.5 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {status.available ? (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-400">
                        <CheckCircle2 size={11} />
                        ADA DI ASET ({status.stockQty})
                      </span>
                    ) : status.inTransit ? (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-sky-500/35 bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                        🚚 SUDAH DIBELI ({status.inTransitQty} PENGIRIMAN)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-400">
                        <AlertTriangle size={11} />
                        PERLU BELI / KURANG
                      </span>
                    )}
                    {status.available && status.inTransitQty > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                        +{status.inTransitQty} dikirim
                      </span>
                    )}
                    <span className="font-display text-sm font-bold text-slate-100 break-words">
                      {tool.name}
                    </span>
                    <span className="font-mono text-xs text-slate-400">× {tool.qty_needed}</span>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={12} className="text-cyan-400" />
                      Lokasi: {status.location}
                    </span>
                    {(status.actualCost > 0 || Number(tool.est_cost) > 0) && (
                      <span className="font-mono text-emerald-300/90">
                        {status.actualCost > 0
                          ? `Modal: ${formatRupiah(status.actualCost)}`
                          : `Est: ${formatRupiah(tool.est_cost)}`}
                      </span>
                    )}
                  </div>
                </div>

                <IconHint title="Hapus Alat" description="Hapus item dari daftar alat" align="right">
                  <button
                    type="button"
                    onClick={() => onRemoveTool(tool.id)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                    aria-label="Hapus alat dari project"
                  >
                    <Trash2 size={15} />
                  </button>
                </IconHint>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ProjectToolsSection;
