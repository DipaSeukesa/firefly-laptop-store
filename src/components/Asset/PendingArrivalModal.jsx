import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, GitMerge, Layers, MapPin, PackageCheck, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const QUICK_LOCATIONS = ['Belum ditempatkan', 'RK1-A1', 'RK2-A1', 'RK3-A1', 'MJ1', 'MJ2', 'MJ3'];

const PendingArrivalModal = ({ isOpen, pendingAsset, existingAssets = [], onClose, onCompleted }) => {
  const [location, setLocation] = useState('Belum ditempatkan');
  const [actionMode, setActionMode] = useState('separate'); // 'merge' | 'separate'
  const [saving, setSaving] = useState(false);

  const matchedExisting = React.useMemo(() => {
    if (!pendingAsset) return null;
    const targetName = String(pendingAsset.nama_barang || '').trim().toLowerCase();
    return (
      existingAssets.find(
        (a) =>
          a.id !== pendingAsset.id &&
          a.status_barang !== 'Dalam Pengiriman' &&
          a.status_barang !== 'Habis' &&
          String(a.nama_barang || '').trim().toLowerCase() === targetName
      ) || null
    );
  }, [pendingAsset, existingAssets]);

  const samePrice =
    matchedExisting &&
    Number(matchedExisting.harga_modal || 0) === Number(pendingAsset?.harga_modal || 0);

  useEffect(() => {
    if (isOpen && pendingAsset) {
      setLocation('Belum ditempatkan');
      // Jika nama sama & harga sama -> sarankan merge; jika harga beda -> pisah baris agar harga modal akurat
      setActionMode(matchedExisting && samePrice ? 'merge' : 'separate');
    }
  }, [isOpen, pendingAsset, matchedExisting, samePrice]);

  if (!isOpen || !pendingAsset || typeof document === 'undefined') return null;

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      if (actionMode === 'merge' && matchedExisting) {
        const nextQty = (Number(matchedExisting.qty) || 0) + (Number(pendingAsset.qty) || 1);
        const { error: updErr } = await supabase
          .from('assets')
          .update({ qty: nextQty, status_barang: 'Tersedia' })
          .eq('id', matchedExisting.id);
        if (updErr) throw updErr;

        const { error: delErr } = await supabase
          .from('assets')
          .delete()
          .eq('id', pendingAsset.id);
        if (delErr) throw delErr;
      } else {
        const cleanLoc = String(location || '').trim() || 'Belum ditempatkan';
        const { error: updErr } = await supabase
          .from('assets')
          .update({
            status_barang: 'Tersedia',
            lokasi_penyimpanan: cleanLoc,
          })
          .eq('id', pendingAsset.id);
        if (updErr) throw updErr;
      }

      if (onCompleted) await onCompleted();
      onClose();
    } catch (err) {
      alert('Gagal memproses kedatangan barang: ' + (err?.message || err));
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Konfirmasi Barang Sampai"
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl relative space-y-4"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute right-4 top-4 rounded-full bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
        >
          <X size={16} />
        </button>

        <div>
          <div className="flex items-center gap-2 text-emerald-400">
            <PackageCheck size={19} />
            <h3 className="font-display text-base font-bold text-slate-50">
              Barang Sudah Sampai
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-300 font-semibold">{pendingAsset.nama_barang}</p>
          <p className="text-[11px] font-mono text-slate-400">
            Qty: {pendingAsset.qty || 1} • Modal: Rp{' '}
            {Number(pendingAsset.harga_modal || 0).toLocaleString('id-ID')}
          </p>
        </div>

        <form onSubmit={handleConfirm} className="space-y-3.5">
          {matchedExisting && (
            <div className="rounded-2xl border border-cyan-500/30 bg-cyan-950/20 p-3 space-y-2.5">
              <p className="text-xs text-cyan-200 font-semibold">
                Ditemukan stok sejenis di gudang ({matchedExisting.qty || 0} pcs • Modal Rp{' '}
                {Number(matchedExisting.harga_modal || 0).toLocaleString('id-ID')}):
              </p>

              {!samePrice && (
                <p className="text-[11px] text-amber-300">
                  Harga modal berbeda — disarankan <strong>Simpan Baris Terpisah</strong> agar
                  riwayat harga modal tiap batch tetap akurat.
                </p>
              )}

              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setActionMode('merge')}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors ${
                    actionMode === 'merge'
                      ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-700 bg-slate-950 text-slate-400'
                  }`}
                >
                  <GitMerge size={14} className="shrink-0" />
                  <span>
                    Gabung (Merge) ke stok yang ada (+{pendingAsset.qty || 1} pcs)
                    {samePrice ? ' • Disarankan' : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActionMode('separate')}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors ${
                    actionMode === 'separate'
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300'
                      : 'border-slate-700 bg-slate-950 text-slate-400'
                  }`}
                >
                  <Layers size={14} className="shrink-0" />
                  <span>
                    Simpan sebagai baris terpisah {!samePrice ? '• Disarankan' : ''}
                  </span>
                </button>
              </div>
            </div>
          )}

          {actionMode === 'separate' && (
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin size={12} className="text-cyan-400" />
                Lokasi Penyimpanan / Rak
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Contoh: RK2-A1 atau MJ1"
                className="w-full h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_LOCATIONS.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setLocation(loc)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border transition-colors ${
                      location === loc
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300'
                        : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              <CheckCircle2 size={14} />
              <span>{saving ? 'Menyimpan...' : 'Konfirmasi Sampai'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default PendingArrivalModal;
