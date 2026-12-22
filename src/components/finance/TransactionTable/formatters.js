// src/components/finance/TransactionTable/formatters.js
// Helper pemformatan waktu WITA/GMT, nominal Rupiah, dan pengelompokan transaksi

export const formatWitaAndGmt = (createdAt) => {
  if (!createdAt) return null;
  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return null;

  const wita = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Makassar',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);

  const gmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);

  return `${wita} WITA • ${gmt} GMT`;
};

export const formatIDR = (num) => 'Rp ' + Math.abs(num).toLocaleString('id-ID');

export const formatShortAmount = (num) => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}jt`;
  if (num >= 1000) return `${Math.round(num / 1000)}rb`;
  return `${num}`;
};

export const getDayName = (dateStr) =>
  new Date(dateStr).toLocaleDateString('id-ID', { weekday: 'long' });

export const getTodayWitaStr = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar' }).format(new Date());

export const groupTransactionsByMonthAndDay = (dataToProcess = []) => {
  const dailyGroups = dataToProcess.reduce((groups, t) => {
    const date = t.tanggal;
    if (!groups[date]) {
      groups[date] = {
        items: [],
        netDaily: 0,
        dailyIncome: 0,
        dailyExpense: 0,
        expenseSubs: {},
      };
    }

    const amount = Number(t.jumlah || 0);
    const hpp = Number(t.harga_beli || 0);
    const fee = Number(t.fee_transfer || 0);
    const isPemasukan = (t.kategori || '').toLowerCase().includes('pemasukan');
    const isTransfer = t.dari_wallet_id && t.ke_wallet_id;

    if (isTransfer) {
      groups[date].netDaily -= fee;
      if (fee > 0) {
        groups[date].dailyExpense += fee;
        groups[date].expenseSubs['Fee Transfer'] =
          (groups[date].expenseSubs['Fee Transfer'] || 0) + fee;
      }
    } else if (isPemasukan) {
      const profit = (t.kategori || '').toLowerCase().includes('penjualan')
        ? amount - hpp
        : amount;
      groups[date].netDaily += profit;
      groups[date].dailyIncome += amount;
    } else {
      groups[date].netDaily -= amount;
      groups[date].dailyExpense += amount;
      const subLabel = t.sub_kategori || t.kategori || 'Lainnya';
      groups[date].expenseSubs[subLabel] =
        (groups[date].expenseSubs[subLabel] || 0) + amount;
    }

    groups[date].items.push(t);
    return groups;
  }, {});

  return Object.entries(dailyGroups).reduce((months, [dateStr, dailyData]) => {
    const d = new Date(dateStr);
    const monthYear = d.toLocaleString('id-ID', { month: 'long', year: 'numeric' });
    const monthKey = dateStr.slice(0, 7);

    if (!months[monthYear]) {
      months[monthYear] = {
        monthKey,
        netMonthly: 0,
        days: {},
        expenseSubs: {},
      };
    }

    months[monthYear].days[dateStr] = dailyData;
    months[monthYear].netMonthly += dailyData.netDaily;
    Object.entries(dailyData.expenseSubs || {}).forEach(([sub, amt]) => {
      months[monthYear].expenseSubs[sub] =
        (months[monthYear].expenseSubs[sub] || 0) + Number(amt || 0);
    });
    return months;
  }, {});
};
