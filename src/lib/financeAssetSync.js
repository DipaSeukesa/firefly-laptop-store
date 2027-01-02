import { supabase } from './supabase';

export const isAssetPurchase = (tx) =>
  String(tx?.kategori || '').trim().toLowerCase() === 'pembelian aset';

export const mapSubcategoryToLayer = (subKategori) => {
  const lower = String(subKategori || '').toLowerCase();
  if (lower.includes('laptop')) return 1;
  if (lower.includes('alat') || lower.includes('tool')) return 3;
  return 2;
};

const normalizeAssetStatus = (status) =>
  status === 'Dalam Pengiriman' ? 'Dalam Pengiriman' : 'Tersedia';

const buildNewAssetPayload = (financeRecord, assetStatus = 'Dalam Pengiriman') => {
  const statusBarang = normalizeAssetStatus(assetStatus);
  return {
    nama_barang: String(financeRecord.keterangan || 'Aset Baru').trim(),
    kategori_layer: mapSubcategoryToLayer(financeRecord.sub_kategori),
    kategori_barang: financeRecord.sub_kategori || 'Sparepart & Komponen',
    qty: 1,
    harga_modal: Math.max(0, Number(financeRecord.jumlah) || 0),
    status_barang: statusBarang,
    kondisi: 'Bagus',
    lokasi_penyimpanan:
      statusBarang === 'Dalam Pengiriman' ? 'Dalam Pengiriman' : 'Belum ditempatkan',
    sumber_perolehan: 'Pembelian Toko (Finance)',
    satuan: 'pcs',
    tanggal_masuk: financeRecord.tanggal || null,
    foto_url: financeRecord.foto_url || null,
    finance_id: financeRecord.id,
  };
};

/**
 * Sinkronisasi otomatis 1 transaksi Finance ke tabel public.assets
 */
export const syncFinanceRecordToAsset = async (
  financeRecord,
  assetStatus = 'Dalam Pengiriman'
) => {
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
    .select('id, status_barang, lokasi_penyimpanan, foto_url')
    .eq('finance_id', financeRecord.id)
    .maybeSingle();

  if (findErr) {
    console.warn('Gagal memeriksa aset terkait:', findErr.message);
    return;
  }

  if (existing?.id) {
    const nextStatus = assetStatus ? normalizeAssetStatus(assetStatus) : existing.status_barang;
    let nextLocation = existing.lokasi_penyimpanan;
    if (nextStatus === 'Dalam Pengiriman' && existing.lokasi_penyimpanan === 'Belum ditempatkan') {
      nextLocation = 'Dalam Pengiriman';
    } else if (
      nextStatus === 'Tersedia' &&
      existing.lokasi_penyimpanan === 'Dalam Pengiriman'
    ) {
      nextLocation = 'Belum ditempatkan';
    }

    const { error: updateErr } = await supabase
      .from('assets')
      .update({
        nama_barang: String(financeRecord.keterangan || 'Aset Baru').trim(),
        kategori_layer: mapSubcategoryToLayer(financeRecord.sub_kategori),
        kategori_barang: financeRecord.sub_kategori || 'Sparepart & Komponen',
        harga_modal: Math.max(0, Number(financeRecord.jumlah) || 0),
        tanggal_masuk: financeRecord.tanggal || null,
        status_barang: nextStatus,
        lokasi_penyimpanan: nextLocation,
        foto_url: financeRecord.foto_url || existing.foto_url || null,
      })
      .eq('id', existing.id);

    if (updateErr) console.warn('Gagal update aset terkait:', updateErr.message);
    return;
  }

  const { error: insertErr } = await supabase
    .from('assets')
    .insert([buildNewAssetPayload(financeRecord, assetStatus)]);

  if (insertErr) console.warn('Gagal insert aset otomatis dari Finance:', insertErr.message);
};

/**
 * Sinkronisasi batch transaksi baru ke tabel public.assets
 */
export const syncFinanceBatchToAssets = async (
  financeRecords = [],
  defaultStatus = 'Dalam Pengiriman'
) => {
  const assetRecords = (financeRecords || []).filter(
    (rec) => rec?.id && isAssetPurchase(rec)
  );
  if (assetRecords.length === 0) return;

  const payloads = assetRecords.map((rec) =>
    buildNewAssetPayload(rec, rec.asset_status || defaultStatus)
  );
  const { error } = await supabase.from('assets').insert(payloads);
  if (error) console.warn('Gagal insert batch aset dari Finance:', error.message);
};

/**
 * Ambil map aset terhubung berdasarkan daftar finance_id
 */
export const fetchLinkedAssetsMap = async (financeIds = []) => {
  const validIds = (financeIds || []).filter(Boolean);
  if (validIds.length === 0) return {};

  const { data, error } = await supabase
    .from('assets')
    .select('id, finance_id, nama_barang, status_barang, lokasi_penyimpanan, foto_url')
    .in('finance_id', validIds);

  if (error) {
    console.warn('Gagal memuat aset terkait transaksi:', error.message);
    return {};
  }

  return (data || []).reduce((acc, item) => {
    if (item.finance_id) acc[item.finance_id] = item;
    return acc;
  }, {});
};

/**
 * Konfirmasi barang aset sudah sampai -> ubah ke Tersedia & atur lokasi rak
 */
export const confirmAssetArrival = async (assetId, lokasiPenyimpanan = 'Belum ditempatkan') => {
  if (!assetId) return;
  const cleanLoc = String(lokasiPenyimpanan || '').trim() || 'Belum ditempatkan';
  const { error } = await supabase
    .from('assets')
    .update({
      status_barang: 'Tersedia',
      lokasi_penyimpanan: cleanLoc,
    })
    .eq('id', assetId);

  if (error) throw error;
};
