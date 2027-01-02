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

export const getTodayWitaDate = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Makassar' });

export const formatDueDateInfo = (dueDateStr) => {
  if (!dueDateStr) return null;
  const todayStr = getTodayWitaDate();
  const [y, m, d] = String(dueDateStr).split('-').map(Number);
  if (!y || !m || !d) return null;

  const dateObj = new Date(Date.UTC(y, m - 1, d));
  const label = dateObj.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  });

  const isOverdue = dueDateStr < todayStr;
  const isToday = dueDateStr === todayStr;

  return { label, isOverdue, isToday };
};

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
      inTransit: false,
      stockQty: 0,
      actualCost: 0,
      location: '-',
      condition: 'Belum ada di Gudang Aset',
    };
  }

  const stockQty = Number(matched.qty) || 0;
  const inTransit = matched.status_barang === 'Dalam Pengiriman';
  return {
    available: !inTransit && stockQty >= (Number(tool.qty_needed) || 1),
    inTransit,
    stockQty,
    actualCost: Number(matched.harga_modal) || 0,
    location: inTransit
      ? 'Dalam Pengiriman'
      : matched.lokasi_penyimpanan || 'Belum ditempatkan',
    condition: matched.kondisi || 'Bagus',
  };
};
