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

// Resolusi status alat terhadap Gudang Aset Supabase secara real-time (memisahkan stok fisik vs pengiriman)
export const resolveToolStatus = (tool, assets = []) => {
  const toolNameLower = (tool.name || '').trim().toLowerCase();
  const matchedList = assets.filter((a) => {
    if (tool.asset_id && String(a.id) === String(tool.asset_id)) return true;
    if (!toolNameLower) return false;
    return (a.nama_barang || '').toLowerCase().includes(toolNameLower);
  });

  if (matchedList.length === 0) {
    return {
      available: false,
      inTransit: false,
      stockQty: 0,
      inTransitQty: 0,
      actualCost: 0,
      location: '-',
      condition: 'Belum ada di Gudang Aset',
    };
  }

  const readyRows = matchedList.filter(
    (a) =>
      a.status_barang !== 'Dalam Pengiriman' &&
      a.status_barang !== 'Habis' &&
      a.status_barang !== 'Terjual'
  );
  const transitRows = matchedList.filter((a) => a.status_barang === 'Dalam Pengiriman');

  const stockQty = readyRows.reduce((sum, a) => sum + (Number(a.qty) || 0), 0);
  const inTransitQty = transitRows.reduce((sum, a) => sum + (Number(a.qty) || 0), 0);
  const needed = Number(tool.qty_needed) || 1;
  const available = stockQty >= needed;
  const inTransit = !available && stockQty + inTransitQty >= needed;

  const primaryRow = readyRows[0] || transitRows[0] || matchedList[0];

  return {
    available,
    inTransit,
    stockQty,
    inTransitQty,
    actualCost: Number(primaryRow?.harga_modal) || 0,
    location:
      readyRows.length > 0
        ? readyRows[0].lokasi_penyimpanan || 'Belum ditempatkan'
        : 'Dalam Pengiriman',
    condition: primaryRow?.kondisi || 'Bagus',
  };
};
