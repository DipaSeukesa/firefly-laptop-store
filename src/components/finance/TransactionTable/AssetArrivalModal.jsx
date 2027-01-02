import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, MapPin, PackageCheck, X } from 'lucide-react';
import { confirmAssetArrival } from '../../../lib/financeAssetSync';

const QUICK_LOCATIONS = [
  'Belum ditempatkan',
  'RK1-A1',
  'RK2-A1',
  'RK3-A1',
  'MJ1',
  'MJ2',
  'MJ3',
];

const AssetArrivalModal = ({ isOpen, asset, onClose, onConfirmed }) => {
  const [location, setLocation] = useState('Belum ditempatkan');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen && asset) {
      const curr = asset.lokasi_penyimpanan;
      setLocation(curr && curr !== 'Dalam Pengiriman' ? curr : 'Belum ditempatkan');
    }
  }, [isOpen, asset]);

  if (!isOpen || !asset || typeof document === 'undefined') return null;

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await confirmAssetArrival(asset.id, location);
      if (onConfirmed) await onConfirmed();
      onClose();
    } catch (err) {
      alert('Gagal konfirmasi kedatangan aset: ' + (err?.message || err));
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
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl relative"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute right-4 top-4 rounded-full bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
        >
          <X size={16} />
        </button>

        <div className="flex items-center gap-2 text-emerald-400">
          <PackageCheck size={19} />
          <h3 className="font-display text-base font-bold text-slate-50">
            Konfirmasi Barang Sampai
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Ubah status <strong className="text-slate-200">{asset.nama_barang}</strong> menjadi{' '}
          <span className="text-emerald-400 font-semibold">Tersedia</span> dan atur lokasi
          penyimpanan di Gudang Aset.
        </p>

        <form onSubmit={handleConfirm} className="mt-4 space-y-3">
          <div>
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
              <MapPin size={12} className="text-cyan-400" />
              Lokasi Penyimpanan / Rak
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Contoh: RK2-B1 atau MJ1"
              className="w-full h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            />
          </div>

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

          <div className="flex justify-end gap-2 pt-2">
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

export default AssetArrivalModal;
