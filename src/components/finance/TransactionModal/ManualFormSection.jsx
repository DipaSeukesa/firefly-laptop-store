import React from 'react';
import { Camera, Loader2, Trash2 } from 'lucide-react';
import { getSubcategoriesFor } from '../../../lib/financeCategories';

const formatRupiah = (angka) => {
  if (!angka) return '';
  return new Intl.NumberFormat('id-ID').format(angka);
};

const parseAngka = (str) => str.toString().replace(/\./g, '');

const ManualFormSection = ({
  formData,
  setFormData,
  wallets,
  asetWalletId,
  uploadingPhoto,
  handleReceiptUpload,
}) => {
  return (
    <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
      {/* Switch Toko / Pribadi */}
      <div className="grid grid-cols-2 gap-2 p-1 bg-white/5 rounded-2xl border border-white/5">
        <button
          type="button"
          onClick={() =>
            setFormData({
              ...formData,
              tipe_transaksi: 'toko',
              kategori: 'pemasukan penjualan',
              dari_wallet_id: '',
              ke_wallet_id: '',
            })
          }
          className={`py-3 rounded-xl font-bold text-[10px] uppercase transition-all ${
            formData.tipe_transaksi === 'toko' ? 'bg-indigo-600 text-white' : 'text-slate-500'
          }`}
        >
          Toko
        </button>
        <button
          type="button"
          onClick={() =>
            setFormData({
              ...formData,
              tipe_transaksi: 'pribadi',
              kategori: 'Pemasukan',
              dari_wallet_id: '',
              ke_wallet_id: '',
            })
          }
          className={`py-3 rounded-xl font-bold text-[10px] uppercase transition-all ${
            formData.tipe_transaksi === 'pribadi' ? 'bg-rose-600 text-white' : 'text-slate-500'
          }`}
        >
          Pribadi
        </button>
      </div>

      {/* Baris Kategori & Tanggal */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase ml-2">Kategori</label>
          <select
            value={formData.kategori}
            onChange={(e) => {
              const val = e.target.value;
              let targetWallet = '';
              if (val === 'pembelian aset') targetWallet = asetWalletId || '';

              setFormData({
                ...formData,
                kategori: val,
                sub_kategori: '',
                dari_wallet_id: '',
                ke_wallet_id: targetWallet,
              });
            }}
            className="w-full bg-slate-800 border border-white/10 p-4 rounded-2xl outline-none mt-1 text-sm text-white"
          >
            {formData.tipe_transaksi === 'toko' ? (
              <>
                <option value="pemasukan penjualan">Pemasukan Penjualan</option>
                <option value="pemasukan jasa">Pemasukan Jasa</option>
                <option value="pembelian aset">Pembelian Aset Toko</option>
                <option value="pengeluaran operasional">Pengeluaran Operasional</option>
              </>
            ) : (
              <>
                <option value="Pemasukan">Pemasukan Pribadi</option>
                <option value="Pengeluaran">Pengeluaran Pribadi</option>
                <option value="transfer">Transfer Antar Dompet</option>
              </>
            )}
          </select>
        </div>
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase ml-2">Tanggal</label>
          <input
            type="date"
            required
            value={formData.tanggal}
            onChange={(e) => setFormData({ ...formData, tanggal: e.target.value })}
            className="w-full bg-slate-800 border border-white/10 p-4 rounded-2xl text-sm mt-1 text-white outline-none"
          />
        </div>
      </div>

      {/* Keterangan */}
      <div>
        <label className="text-[10px] font-bold text-slate-500 uppercase ml-2">Keterangan</label>
        <input
          required
          placeholder="Detail transaksi..."
          value={formData.keterangan}
          onChange={(e) => setFormData({ ...formData, keterangan: e.target.value })}
          className="w-full bg-slate-800 border border-white/10 p-4 rounded-2xl text-sm mt-1 text-white outline-none"
        />
      </div>

      {/* Sub Jenis / Sub Kategori (Pribadi & Toko) */}
      {formData.kategori !== 'transfer' &&
        getSubcategoriesFor(formData.tipe_transaksi, formData.kategori).length > 0 && (
          <div className="animate-in fade-in duration-300">
            <label className="text-[10px] font-bold text-slate-500 uppercase ml-2">
              Sub Kategori ({formData.kategori})
            </label>
            <select
              required={formData.tipe_transaksi === 'pribadi'}
              value={formData.sub_kategori}
              onChange={(e) => setFormData({ ...formData, sub_kategori: e.target.value })}
              className="w-full bg-slate-800 border border-white/10 p-4 rounded-2xl outline-none mt-1 text-sm text-white"
            >
              <option value="">-- Pilih Sub Kategori --</option>
              {getSubcategoriesFor(formData.tipe_transaksi, formData.kategori).map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        )}

      {/* Status Pengiriman Aset (khusus Pembelian Aset Toko) */}
      {formData.kategori === 'pembelian aset' && (
        <div className="rounded-2xl border border-cyan-500/25 bg-slate-900/70 p-3 space-y-2">
          <label className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider block">
            Status Barang di Gudang Aset
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { value: 'Dalam Pengiriman', label: '🚚 Dalam Pengiriman' },
              { value: 'Tersedia', label: '✅ Sudah Sampai' },
            ].map((opt) => {
              const active = (formData.asset_status || 'Dalam Pengiriman') === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, asset_status: opt.value })}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                    active
                      ? opt.value === 'Dalam Pengiriman'
                        ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                        : 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-700 bg-slate-800/70 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Alur Dompet */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[10px] font-bold text-rose-400 uppercase ml-2">Dari (Sumber)</label>
          <select
            disabled={formData.kategori.includes('pemasukan') || formData.kategori === 'Pemasukan'}
            required={!(formData.kategori.includes('pemasukan') || formData.kategori === 'Pemasukan')}
            value={formData.dari_wallet_id}
            onChange={(e) => setFormData({ ...formData, dari_wallet_id: e.target.value })}
            className="w-full bg-slate-800 border border-white/10 p-4 rounded-2xl text-sm mt-1 text-white outline-none disabled:opacity-50 disabled:bg-slate-900"
          >
            {formData.kategori.includes('pemasukan') || formData.kategori === 'Pemasukan' ? (
              <option value="">Sumber Luar</option>
            ) : (
              <>
                <option value="">-- Pilih Sumber --</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </>
            )}
          </select>
        </div>

        <div>
          <label className="text-[10px] font-bold text-emerald-400 uppercase ml-2">
            Ke (Target)
          </label>
          <select
            disabled={
              (formData.kategori.includes('pengeluaran') ||
                formData.kategori === 'Pengeluaran' ||
                formData.kategori === 'pengeluaran operasional') &&
              formData.kategori !== 'pembelian aset'
            }
            required
            value={formData.ke_wallet_id}
            onChange={(e) => setFormData({ ...formData, ke_wallet_id: e.target.value })}
            className="w-full bg-slate-800 border border-white/10 p-4 rounded-2xl text-sm mt-1 text-white outline-none disabled:opacity-50 disabled:bg-slate-900"
          >
            {formData.kategori === 'pembelian aset' ? (
              <option value={asetWalletId}>
                {wallets.find((w) => w.id === asetWalletId)?.name || 'Aset Toko'}
              </option>
            ) : formData.kategori.includes('pengeluaran') ||
              formData.kategori === 'Pengeluaran' ||
              formData.kategori === 'pengeluaran operasional' ? (
              <option value="">Ke Luar (Otomatis)</option>
            ) : (
              <>
                <option value="">-- Pilih Target --</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </>
            )}
          </select>
        </div>
      </div>

      {/* Nominal Section */}
      <div className="grid grid-cols-2 gap-3">
        <div
          className={
            formData.kategori === 'pemasukan penjualan' ||
            formData.kategori === 'pemasukan jasa' ||
            formData.kategori === 'transfer'
              ? 'col-span-1'
              : 'col-span-2'
          }
        >
          <label className="text-[10px] font-bold text-indigo-400 uppercase ml-2 flex justify-between">
            <span>{formData.kategori === 'transfer' ? 'Nominal Transfer' : 'Nominal'}</span>
            <span className="text-slate-500 font-black">IDR</span>
          </label>

          <input
            type="text"
            required
            placeholder="0"
            value={formatRupiah(formData.jumlah)}
            onChange={(e) => {
              const cleanValue = parseAngka(e.target.value);
              if (!isNaN(cleanValue)) {
                setFormData({ ...formData, jumlah: cleanValue });
              }
            }}
            className="w-full bg-slate-800 border border-white/10 p-4 rounded-2xl font-black mt-1 text-white outline-none text-xl focus:border-indigo-500 transition-all"
          />

          {formData.jumlah && formData.jumlah.length > 0 && formData.jumlah.length < 7 && (
            <div className="flex gap-2 mt-3 overflow-x-auto pb-2 no-scrollbar animate-in slide-in-from-top-1 duration-200">
              {[1, 10, 100, 1000].map((multiplier) => {
                const suggestion =
                  parseInt(formData.jumlah, 10) *
                  Math.pow(10, multiplier.toString().length - 1);
                if (suggestion > parseInt(formData.jumlah, 10) && suggestion < 1000000000) {
                  return (
                    <button
                      key={multiplier}
                      type="button"
                      onClick={() => setFormData({ ...formData, jumlah: suggestion.toString() })}
                      className="bg-indigo-500/10 hover:bg-indigo-600 border border-indigo-500/20 hover:border-indigo-500 px-4 py-2 rounded-xl text-[11px] font-black text-indigo-400 hover:text-white transition-all whitespace-nowrap"
                    >
                      +{formatRupiah(suggestion)}
                    </button>
                  );
                }
                return null;
              })}
            </div>
          )}
        </div>

        {(formData.kategori === 'pemasukan penjualan' ||
          formData.kategori === 'pemasukan jasa' ||
          formData.kategori === 'transfer') && (
          <div className="animate-in fade-in slide-in-from-right-2 duration-300">
            <label className="text-[10px] font-bold text-rose-500 uppercase ml-2 flex justify-between">
              <span>{formData.kategori === 'transfer' ? 'Fee Admin' : 'Modal (HPP)'}</span>
              <span className="opacity-50 text-[8px]">Opsional</span>
            </label>
            <input
              type="text"
              placeholder="0"
              value={formatRupiah(
                formData.kategori === 'transfer' ? formData.fee_transfer : formData.harga_beli
              )}
              onChange={(e) => {
                const cleanValue = parseAngka(e.target.value);
                if (!isNaN(cleanValue)) {
                  if (formData.kategori === 'transfer') {
                    setFormData({ ...formData, fee_transfer: cleanValue });
                  } else {
                    setFormData({ ...formData, harga_beli: cleanValue });
                  }
                }
              }}
              className="w-full bg-slate-800 border border-white/10 p-4 rounded-2xl mt-1 text-white outline-none font-bold focus:border-rose-500 transition-all text-lg"
            />
          </div>
        )}
      </div>

      {/* FOTO NOTA / STRUK BELANJA */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Camera size={14} className="text-cyan-400" />
            Foto Nota / Struk Belanja (Opsional)
          </span>
          <span className="font-mono text-[10px] text-slate-400">
            firefly/catatan keuangan
          </span>
        </div>

        {formData.foto_url ? (
          <div className="flex items-center gap-3">
            <a
              href={formData.foto_url}
              target="_blank"
              rel="noopener noreferrer"
              className="block h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-700"
            >
              <img src={formData.foto_url} alt="Nota transaksi" className="h-full w-full object-cover" />
            </a>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-emerald-400">Foto tersimpan di Cloudinary</p>
              <p className="text-[11px] text-slate-400 truncate">{formData.foto_url}</p>
            </div>
            <button
              type="button"
              onClick={() => setFormData((prev) => ({ ...prev, foto_url: '' }))}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white"
              aria-label="Hapus foto nota"
            >
              <Trash2 size={15} />
            </button>
          </div>
        ) : (
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 bg-slate-900/70 px-4 py-3 text-xs font-semibold text-slate-300 hover:border-cyan-400 hover:text-cyan-300 transition-colors">
            {uploadingPhoto ? (
              <>
                <Loader2 size={15} className="animate-spin text-cyan-400" />
                <span>Mengunggah ke Cloudinary...</span>
              </>
            ) : (
              <>
                <Camera size={15} className="text-cyan-400" />
                <span>Pilih Foto Nota dari Galeri / File</span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              disabled={uploadingPhoto}
              onChange={(e) => handleReceiptUpload(e, false)}
              className="hidden"
            />
          </label>
        )}
      </div>
    </div>
  );
};

export default ManualFormSection;
