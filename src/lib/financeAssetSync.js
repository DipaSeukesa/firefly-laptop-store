import { supabase } from './supabase';

export const isAssetPurchase = (tx) =>
  String(tx?.kategori || '').trim().toLowerCase() === 'pembelian aset';

export const mapSubcategoryToLayer = (subKategori) => {
  const lower = String(subKategori || '').toLowerCase();
  if (lower.includes('laptop')) return 1;
  if (lower.includes('alat') || lower.includes('tool')) return 3;
  return 2;
};

const buildNewAssetPayload = (financeRecord) => ({
  nama_barang: String(financeRecord.keterangan || 'Aset Baru').trim(),
  kategori_layer: mapSubcategoryToLayer(financeRecord.sub_kategori),
  kategori_barang: financeRecord.sub_kategori || 'Sparepart & Komponen',
  qty: 1,
  harga_modal: Math.max(0, Number(financeRecord.jumlah) || 0),
  status_barang: 'Tersedia',
  kondisi: 'Bagus',
  lokasi_penyimpanan: 'Belum ditempatkan',
  sumber_perolehan: 'Pembelian Toko (Finance)',
  satuan: 'pcs',
  tanggal_masuk: financeRecord.tanggal || null,
  foto_url: financeRecord.foto_url || null,
  finance_id: financeRecord.id,
});

/**
 * Sinkronisasi otomatis 1 transaksi Finance ke tabel public.assets:
 * - Jika kategori === 'pembelian aset': insert baru atau update baris terkait (berdasarkan finance_id)
 * - Jika kategori berubah menjadi bukan 'pembelian aset': hapus baris terkait di assets
 */
export const syncFinanceRecordToAsset = async (financeRecord) => {
  if (!financeRecord?.id) return;

  if (!isAssetPurchase(financeRecord)) {
    const { error } = await supabase
      .from('assets')
      .delete()
      .eq('finance_id', financeRecord.id);
    if (error) console.warn('Gagal hapus aset terkait saat ubah kategori:', error.message);
    return;
  }

  const { data: existing, error: findErr } = await supabase
    .from('assets')
    .select('id')
    .eq('finance_id', financeRecord.id)
    .maybeSingle();

  if (findErr) {
    console.warn('Gagal memeriksa aset terkait:', findErr.message);
    return;
  }

  if (existing?.id) {
    const { error: updateErr } = await supabase
      .from('assets')
      .update({
        nama_barang: String(financeRecord.keterangan || 'Aset Baru').trim(),
        kategori_layer: mapSubcategoryToLayer(financeRecord.sub_kategori),
        kategori_barang: financeRecord.sub_kategori || 'Sparepart & Komponen',
        harga_modal: Math.max(0, Number(financeRecord.jumlah) || 0),
        tanggal_masuk: financeRecord.tanggal || null,
      })
      .eq('id', existing.id);

    if (updateErr) console.warn('Gagal update aset terkait:', updateErr.message);
    return;
  }

  const { error: insertErr } = await supabase
    .from('assets')
    .insert([buildNewAssetPayload(financeRecord)]);

  if (insertErr) console.warn('Gagal insert aset otomatis dari Finance:', insertErr.message);
};

/**
 * Sinkronisasi batch transaksi baru ke tabel public.assets
 */
export const syncFinanceBatchToAssets = async (financeRecords = []) => {
  const assetRecords = (financeRecords || []).filter(
    (rec) => rec?.id && isAssetPurchase(rec)
  );
  if (assetRecords.length === 0) return;

  const payloads = assetRecords.map(buildNewAssetPayload);
  const { error } = await supabase.from('assets').insert(payloads);
  if (error) console.warn('Gagal insert batch aset dari Finance:', error.message);
};
