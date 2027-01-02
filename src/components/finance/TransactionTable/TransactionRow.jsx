import React from 'react';
import { ArrowRight, Pencil, Trash2 } from 'lucide-react';
import IconHint from '../../IconHint';
import { formatIDR, formatWitaAndGmt } from './formatters';

const TransactionRow = ({
  t,
  wallets,
  linkedAsset,
  handleEdit,
  handleDelete,
  onPreviewImage,
  onConfirmArrival,
}) => {
  const isPemasukan = (t.kategori || '').toLowerCase().includes('pemasukan');
  const isTransfer = t.dari_wallet_id && t.ke_wallet_id;
  const isAssetTx = String(t.kategori || '').trim().toLowerCase() === 'pembelian aset';
  const isInTransit = linkedAsset?.status_barang === 'Dalam Pengiriman';

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 px-4 py-3 md:py-2.5 hover:bg-white/[0.01] transition-all group gap-2 md:gap-0 items-center">
      {/* Nama Transaksi & Kategori */}
      <div className="md:col-span-5 flex items-center gap-2.5 min-w-0">
        {t.foto_url && (
          <IconHint title="Lihat Foto Nota" description="Klik untuk membuka gambar ukuran penuh" align="left">
            <button
              type="button"
              onClick={() =>
                onPreviewImage({
                  url: t.foto_url,
                  title: t.keterangan,
                  timeLabel: formatWitaAndGmt(t.created_at),
                })
              }
              className="h-8 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-950 hover:border-cyan-400 transition-colors"
            >
              <img
                src={t.foto_url}
                alt={t.keterangan}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </button>
          </IconHint>
        )}

        <div className="flex flex-col min-w-0 flex-1">
          <div className="flex justify-between items-center md:block">
            <span className="font-semibold text-slate-200 text-xs truncate block pr-2">
              {t.keterangan}
            </span>
            <div className="flex md:hidden gap-3 shrink-0">
              <IconHint title="Edit Catatan" description="Ubah rincian transaksi ini" align="right">
                <button onClick={() => handleEdit(t)} className="text-amber-500/70 p-1">
                  <Pencil size={14} />
                </button>
              </IconHint>
              <IconHint title="Hapus Catatan" description="Hapus transaksi & kembalikan saldo" align="right">
                <button onClick={() => handleDelete(t.id)} className="text-rose-500/70 p-1">
                  <Trash2 size={14} />
                </button>
              </IconHint>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
            <span className="text-[8px] text-indigo-400/80 font-bold uppercase tracking-widest bg-indigo-500/5 px-1.5 py-[1px] rounded border border-indigo-500/10">
              {t.kategori}
            </span>
            {t.sub_kategori && (
              <span className="text-[10px] text-slate-400 font-medium italic truncate">
                {t.sub_kategori}
              </span>
            )}
            {isAssetTx && linkedAsset && (
              isInTransit ? (
                <button
                  type="button"
                  onClick={() => onConfirmArrival && onConfirmArrival(linkedAsset)}
                  className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-1.5 py-[1px] text-[10px] font-bold text-amber-300 hover:bg-amber-500 hover:text-slate-950 transition-colors"
                  title="Klik untuk konfirmasi barang sudah sampai"
                >
                  <span>🚚 Dalam Pengiriman • Konfirmasi</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-[1px] text-[10px] font-bold text-emerald-300">
                  ✅ Di Aset ({linkedAsset.lokasi_penyimpanan || 'Tersedia'})
                </span>
              )
            )}
            {formatWitaAndGmt(t.created_at) && (
              <span className="font-mono text-[10px] text-slate-400">
                {formatWitaAndGmt(t.created_at)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Alur Dompet */}
      <div className="md:col-span-3 flex items-center">
        <div className="flex items-center gap-1.5 text-[8px] font-bold text-slate-500">
          <span
            className={`px-1.5 py-0.5 rounded border border-white/5 bg-white/5 truncate max-w-[60px] ${
              t.dari_wallet_id ? 'text-rose-400/80' : ''
            }`}
          >
            {wallets.find((w) => w.id === t.dari_wallet_id)?.name || 'OUT'}
          </span>
          <ArrowRight size={10} className="opacity-30" />
          <span
            className={`px-1.5 py-0.5 rounded border border-white/5 bg-white/5 truncate max-w-[60px] ${
              t.ke_wallet_id ? 'text-emerald-400/80' : ''
            }`}
          >
            {wallets.find((w) => w.id === t.ke_wallet_id)?.name || 'OUT'}
          </span>
        </div>
      </div>

      {/* Nominal */}
      <div className="md:col-span-2 flex flex-col justify-center md:items-end md:text-right">
        <span
          className={`font-bold text-xs ${
            isTransfer ? 'text-indigo-300' : isPemasukan ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          {isTransfer ? '' : isPemasukan ? '+' : '-'} {formatIDR(t.jumlah)}
        </span>
        {t.fee_transfer > 0 && (
          <span className="text-[7px] text-rose-500/60 font-black uppercase tracking-tighter">
            Fee {formatIDR(t.fee_transfer)}
          </span>
        )}
      </div>

      {/* Aksi Desktop */}
      <div className="hidden md:col-span-2 md:flex items-center justify-end gap-1">
        <IconHint title="Edit Catatan" description="Ubah rincian transaksi ini" align="right">
          <button
            onClick={() => handleEdit(t)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 transition-all opacity-80 group-hover:opacity-100"
          >
            <Pencil size={13} />
          </button>
        </IconHint>
        <IconHint title="Hapus Catatan" description="Hapus transaksi & kembalikan saldo" align="right">
          <button
            onClick={() => handleDelete(t.id)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition-all opacity-80 group-hover:opacity-100"
          >
            <Trash2 size={13} />
          </button>
        </IconHint>
      </div>
    </div>
  );
};

export default TransactionRow;
