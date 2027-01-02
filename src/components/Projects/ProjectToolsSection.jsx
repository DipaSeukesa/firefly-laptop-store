import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, MapPin, Plus, Trash2, Wrench } from 'lucide-react';
import IconHint from '../IconHint';
import { formatRupiah, resolveToolStatus } from './projectConstants';

const ProjectToolsSection = ({ tools = [], assets = [], onAddTool, onRemoveTool }) => {
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [customToolName, setCustomToolName] = useState('');
  const [toolQty, setToolQty] = useState(1);
  const [toolEstCost, setToolEstCost] = useState(0);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const pickedAsset = assets.find((a) => String(a.id) === String(selectedAssetId));
    const name = pickedAsset ? pickedAsset.nama_barang : customToolName.trim();
    if (!name || saving) return;

    setSaving(true);
    try {
      await onAddTool({
        assetId: pickedAsset ? pickedAsset.id : null,
        name,
        qtyNeeded: Math.max(1, Number(toolQty) || 1),
        estCost: Number(toolEstCost) || (pickedAsset ? Number(pickedAsset.harga_modal) || 0 : 0),
      });
      setSelectedAssetId('');
      setCustomToolName('');
      setToolQty(1);
      setToolEstCost(0);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl">
      <h3 className="font-display text-base font-bold text-slate-50 flex items-center gap-2">
        <Wrench size={18} className="text-cyan-400" />
        Daftar Alat &amp; Komponen Dibutuhkan (Cek Otomatis ke Gudang Aset)
      </h3>

      <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
        <select
          aria-label="Pilih alat dari Gudang Aset"
          value={selectedAssetId}
          onChange={(e) => {
            setSelectedAssetId(e.target.value);
            if (e.target.value) setCustomToolName('');
          }}
          className="sm:col-span-4 h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
        >
          <option value="">-- Pilih dari Gudang Aset --</option>
          {assets.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nama_barang} (Stok: {a.qty || 0})
            </option>
          ))}
        </select>

        <input
          type="text"
          aria-label="Ketik nama alat baru"
          value={customToolName}
          disabled={Boolean(selectedAssetId)}
          onChange={(e) => setCustomToolName(e.target.value)}
          placeholder="Atau ketik nama alat baru..."
          className="sm:col-span-4 h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100 disabled:opacity-50"
        />

        <input
          type="number"
          min="1"
          aria-label="Jumlah alat dibutuhkan"
          value={toolQty}
          onChange={(e) => setToolQty(e.target.value)}
          placeholder="Qty"
          className="sm:col-span-1 h-10 rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100 text-center"
        />

        <input
          type="number"
          min="0"
          aria-label="Estimasi harga alat"
          value={toolEstCost}
          onChange={(e) => setToolEstCost(e.target.value)}
          placeholder="Est. Harga"
          className="sm:col-span-2 h-10 rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100"
        />

        <IconHint title="Tambah Alat" description="Tambahkan ke kebutuhan project" align="right">
          <button
            type="submit"
            disabled={saving}
            className="sm:col-span-1 w-full h-10 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs flex items-center justify-center hover:bg-cyan-400 disabled:opacity-50"
            aria-label="Tambah alat"
          >
            <Plus size={16} />
          </button>
        </IconHint>
      </form>

      <div className="mt-4 space-y-2.5">
        {tools.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">
            Belum ada daftar alat untuk project ini. Pilih dari Gudang Aset atau ketik nama alat
            baru di atas.
          </p>
        ) : (
          tools.map((tool) => {
            const status = resolveToolStatus(tool, assets);
            return (
              <div
                key={tool.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/75 px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {status.available ? (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-400">
                        <CheckCircle2 size={12} />
                        ADA DI ASET ({status.stockQty})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-400">
                        <AlertTriangle size={12} />
                        PERLU BELI / KURANG
                      </span>
                    )}
                    <span className="font-display text-sm font-bold text-slate-100">
                      {tool.name}
                    </span>
                    <span className="font-mono text-xs text-slate-400">× {tool.qty_needed}</span>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={12} className="text-cyan-400" />
                      Lokasi: {status.location}
                    </span>
                    {Number(tool.est_cost) > 0 && (
                      <span className="font-mono">Est: {formatRupiah(tool.est_cost)}</span>
                    )}
                  </div>
                </div>

                <IconHint title="Hapus Alat" description="Hapus item dari daftar alat" align="right">
                  <button
                    type="button"
                    onClick={() => onRemoveTool(tool.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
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
