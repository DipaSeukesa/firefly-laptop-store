// src/lib/financeCategories.js
// Daftar subkategori terstruktur untuk analisa keuangan Pribadi & Toko

export const FINANCE_SUBCATEGORIES = {
  pribadi: {
    Pemasukan: [
      'Gaji Guru',
      'Bonus / Freelance',
      'Hibah / Hadiah',
      'Refund / Cashback',
      'Lainnya',
    ],
    Pengeluaran: [
      'Makanan Pokok',
      'Cemilan & Minuman',
      'Transport & Bensin',
      'Pulsa, Kuota & Internet',
      'Tagihan & Utilitas',
      'Kesehatan & Perawatan',
      'Tanggungan & Keluarga',
      'Sedekah & Sosial',
      'Kebutuhan Sekunder',
      'Hiburan & Hobi',
    ],
  },
  toko: {
    'pemasukan penjualan': [
      'Penjualan Laptop',
      'Penjualan Sparepart / Aksesoris',
      'Penjualan Project',
    ],
    'pemasukan jasa': [
      'Servis Hardware / Software',
      'Upgrade RAM / SSD',
      'Install Ulang & Optimasi',
      'Jasa Project / Konsultasi',
    ],
    'pembelian aset': [
      'Stok Laptop Dagangan',
      'Sparepart & Komponen',
      'Alat Kerja & Tools',
    ],
    'pengeluaran operasional': [
      'Ongkir & Packing',
      'Listrik, Air & Internet Lab',
      'Bahan Servis & Konsumabel',
      'Marketing & Iklan',
      'Operasional Lainnya',
    ],
  },
};

export const getSubcategoriesFor = (tipeTransaksi, kategori) => {
  if (!tipeTransaksi || !kategori || kategori === 'transfer') return [];
  return FINANCE_SUBCATEGORIES[tipeTransaksi]?.[kategori] || [];
};

// Subkategori yang muncul di pengeluaran HARIAN sekaligus terakumulasi ke BULANAN
export const DAILY_AND_MONTHLY_SUBS = [
  'Makanan Pokok',
  'Cemilan & Minuman',
  'Tanggungan & Keluarga',
  'Sedekah & Sosial',
  'Ongkir & Packing',
  'Bahan Servis & Konsumabel',
];

// Subkategori yang sifatnya khusus pengeluaran BULANAN (tagihan/rutin/sekunder/bensin)
export const MONTHLY_ONLY_SUBS = [
  'Transport & Bensin',
  'Pulsa, Kuota & Internet',
  'Tagihan & Utilitas',
  'Listrik, Air & Internet Lab',
  'Kesehatan & Perawatan',
  'Kebutuhan Sekunder',
  'Hiburan & Hobi',
  'Marketing & Iklan',
  'Operasional Lainnya',
];

const DAILY_ALIAS_SET = new Set([
  ...DAILY_AND_MONTHLY_SUBS.map((s) => s.toLowerCase()),
  'cemilan',
  'tanggungan',
]);

export const isDailySubcategory = (subName = '') =>
  DAILY_ALIAS_SET.has(String(subName).trim().toLowerCase());

export const getSubcategoryScope = (subName = '') =>
  isDailySubcategory(subName) ? 'both' : 'monthly';

