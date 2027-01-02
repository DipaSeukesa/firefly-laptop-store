export const LEGACY_STORAGE_KEY = 'firefly_projects_v1';

export const PROJECT_TYPES = ['Project Utama', 'Servis Klien', 'Refurbish Laptop'];
export const PROJECT_STATUSES = [
  'Rencana',
  'Mengerjakan',
  'Menunggu Alat',
  'Review / Tes',
  'Ditunda',
  'Selesai',
  'Berjalan',
];

export const formatRupiah = (amount) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

// Resolusi status alat terhadap Gudang Aset Supabase secara real-time
export const resolveToolStatus = (tool, assets = []) => {
  const matched =
    (tool.asset_id && assets.find((a) => String(a.id) === String(tool.asset_id))) ||
    assets.find((a) =>
      (a.nama_barang || '').toLowerCase().includes((tool.name || '').toLowerCase())
    );

  if (!matched) {
    return {
      available: false,
      stockQty: 0,
      location: '-',
      condition: 'Belum ada di Gudang Aset',
    };
  }

  const stockQty = Number(matched.qty) || 0;
  return {
    available: stockQty >= (Number(tool.qty_needed) || 1),
    stockQty,
    location: matched.lokasi_penyimpanan || 'Belum ditempatkan',
    condition: matched.kondisi || 'Bagus',
  };
};
