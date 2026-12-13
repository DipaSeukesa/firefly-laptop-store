import React, { useState } from 'react';
import {
  ArrowRight,
  Pencil,
  Trash2,
  ChevronDown,
  Calendar,
  Clock,
  TrendingUp,
  TrendingDown,
  ListOrdered,
  Archive,
  X,
} from 'lucide-react';
import IconHint from '../IconHint';

const formatWitaAndGmt = (createdAt) => {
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

const TransactionTable = ({
  transactions,
  wallets,
  setShowModal,
  handleEdit,
  handleDelete,
  viewMode = 'table',
  setViewMode,
}) => {
  const [showAll, setShowAll] = useState(false);
  const [collapsedDates, setCollapsedDates] = useState({});
  // STATE BARU: Untuk menyimpan status buka/tutup per bulan
  const [collapsedMonths, setCollapsedMonths] = useState({});
  const [previewImage, setPreviewImage] = useState(null);

  const todayStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Makassar',
  }).format(new Date());

  const sortedData = [...transactions].sort((a, b) => {
    const dateA = new Date(a.tanggal);
    const dateB = new Date(b.tanggal);
    if (dateB - dateA !== 0) return dateB - dateA;
    return b.id - a.id;
  });

  const todayTransactions = sortedData.filter(t => t.tanggal === todayStr);
  const olderTransactions = sortedData.filter(t => t.tanggal !== todayStr);
  const dataToProcess = showAll ? sortedData : todayTransactions;

  // TAHAP 1: Tetap hitung harian seperti logika asli kamu
  const dailyGroups = dataToProcess.reduce((groups, t) => {
    const date = t.tanggal;
    if (!groups[date]) {
      groups[date] = { items: [], netDaily: 0 };
    }
    const amount = Number(t.jumlah || 0);
    const hpp = Number(t.harga_beli || 0);
    const fee = Number(t.fee_transfer || 0);
    const isPemasukan = (t.kategori || "").toLowerCase().includes("pemasukan");
    const isTransfer = t.dari_wallet_id && t.ke_wallet_id;

    if (isTransfer) {
      groups[date].netDaily -= fee;
    } else if (isPemasukan) {
      const profit = t.kategori.toLowerCase().includes('penjualan') ? (amount - hpp) : amount;
      groups[date].netDaily += profit;
    } else {
      groups[date].netDaily -= amount;
    }
    groups[date].items.push(t);
    return groups;
  }, {});

  // TAHAP 2: Kelompokkan hasil harian tadi ke dalam Bulan & Tahun
  const groupedTransactions = Object.entries(dailyGroups).reduce((months, [dateStr, dailyData]) => {
    const d = new Date(dateStr);
    const monthYear = d.toLocaleString('id-ID', { month: 'long', year: 'numeric' });

    if (!months[monthYear]) {
      months[monthYear] = {
        netMonthly: 0,
        days: {}
      };
    }

    months[monthYear].days[dateStr] = dailyData;
    months[monthYear].netMonthly += dailyData.netDaily;

    return months;
  }, {});

  const getDayName = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('id-ID', { weekday: 'long' });
  };

  const formatIDR = (num) => "Rp " + Math.abs(num).toLocaleString('id-ID');

  const toggleDate = (date) => {
    setCollapsedDates(prev => ({ ...prev, [date]: !prev[date] }));
  };

  // FUNGSI BARU: Untuk toggle buka/tutup bulan
  const toggleMonth = (monthYear) => {
    setCollapsedMonths(prev => ({ ...prev, [monthYear]: !prev[monthYear] }));
  };

  return (
    <div className="bg-slate-900 rounded-[1.5rem] border border-white/10 shadow-xl overflow-hidden backdrop-blur-sm">
      
      {/* --- HEADER UTAMA --- */}
      <div className="px-5 py-4 border-b border-white/5 flex justify-between items-center gap-3 bg-white/[0.02]">
        <div className="flex items-center gap-3">
          <h3 className="font-bold text-xs md:text-sm flex items-center gap-2 text-white">
            <Clock size={14} className="text-indigo-400" />
            {showAll ? 'Riwayat' : 'Hari Ini'}
          </h3>

          {setViewMode && (
            <div className="relative flex p-1 bg-slate-950/80 border border-slate-800 rounded-xl overflow-hidden">
              <div
                className="absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-lg transition-all duration-300 shadow"
                style={{
                  transform: `translateX(${viewMode === 'table' ? '0%' : '100%'})`,
                  backgroundColor: viewMode === 'table' ? '#06b6d4' : '#f59e0b',
                }}
              />
              <IconHint title="Arus Kas" description="Tampilkan tabel transaksi harian & bulanan">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  aria-label="Arus Kas"
                  className={`relative z-10 flex h-7 w-9 items-center justify-center rounded-lg transition-colors ${
                    viewMode === 'table' ? 'text-slate-950' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <ListOrdered size={14} />
                </button>
              </IconHint>
              <IconHint title="Laporan Arsip" description="Tampilkan arsip ringkasan per kategori">
                <button
                  type="button"
                  onClick={() => setViewMode('archive')}
                  aria-label="Laporan Arsip"
                  className={`relative z-10 flex h-7 w-9 items-center justify-center rounded-lg transition-colors ${
                    viewMode === 'archive' ? 'text-slate-950' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <Archive size={14} />
                </button>
              </IconHint>
            </div>
          )}
        </div>
        <IconHint title="Catat Transaksi" description="Tambah pemasukan, pengeluaran, atau transfer baru" align="right">
          <button
            onClick={() => setShowModal(true)}
            className="bg-indigo-600 text-white px-4 py-1.5 rounded-xl text-[10px] font-black hover:bg-indigo-500 transition-all active:scale-95 shadow-lg shadow-indigo-500/10"
          >
            + CATAT
          </button>
        </IconHint>
      </div>

      <div className="flex flex-col bg-slate-900/50">
        {Object.keys(groupedTransactions).length > 0 ? (
          Object.entries(groupedTransactions).map(([monthYear, monthData], index) => {
            // Bulan pertama (index 0) otomatis terbuka, sisanya otomatis tertutup kecuali dipicu klik
            const isMonthCollapsed = collapsedMonths[monthYear] ?? (index !== 0);

            return (
              <div key={monthYear} className="border-b border-white/5 last:border-none">
                
                {/* --- SEPARATOR/HEADER BULANAN (Bisa Diklik) --- */}
                <div 
                  onClick={() => toggleMonth(monthYear)}
                  className="bg-slate-950/40 px-4 py-2.5 border-b border-white/5 flex justify-between items-center cursor-pointer hover:bg-slate-950/70 transition-colors group/month"
                >
                  <div className="flex items-center gap-2">
                    <ChevronDown size={14} className={`text-indigo-400 transition-transform duration-300 ${isMonthCollapsed ? '-rotate-90' : ''}`} />
                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">
                      {monthYear}
                    </span>
                  </div>
                  <span className={`text-[9px] font-black px-2 py-0.5 rounded-md ${
                    monthData.netMonthly >= 0 ? 'text-emerald-400 bg-emerald-500/5' : 'text-rose-400 bg-rose-500/5'
                  }`}>
                    {monthData.netMonthly >= 0 ? '+' : '-'} {formatIDR(monthData.netMonthly)}
                  </span>
                </div>

                {/* --- DAFTAR HARI DI DALAM BULAN (Hanya render jika tidak di-collapse) --- */}
                {!isMonthCollapsed && (
                  <div className="divide-y divide-white/[0.02] bg-slate-900/20 animate-in fade-in duration-200">
                    {Object.entries(monthData.days).map(([date, data]) => {
                      const isCollapsed = collapsedDates[date] ?? (date !== todayStr);

                      return (
                        <div key={date} className="flex flex-col">
                          
                          {/* STICKY DATE SEPARATOR */}
                          <div 
                            onClick={() => toggleDate(date)}
                            className="sticky top-0 z-10 bg-slate-800/90 backdrop-blur-md px-4 md:px-6 py-3 border-b border-white/5 flex justify-between items-center cursor-pointer hover:bg-slate-800 transition-colors group/header"
                          >
                            <div className="flex items-center gap-3">
                              <ChevronDown size={16} className={`text-slate-500 transition-transform duration-300 ${isCollapsed ? '-rotate-90' : ''}`} />
                              <div className="flex flex-col">
                                <span className="text-[11px] font-black text-white uppercase tracking-wider leading-none">
                                  {date === todayStr ? 'Hari Ini' : getDayName(date)}
                                </span>
                                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter mt-1">
                                  {new Date(date).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}
                                </span>
                              </div>
                            </div>

                            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[10px] font-black transition-all
                              ${data.netDaily >= 0 
                                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                                : 'bg-rose-500/10 border-rose-500/20 text-rose-400'}`}>
                              {data.netDaily >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                              <span className="opacity-60 text-[8px] uppercase tracking-tighter mr-1 hidden md:inline">Net</span>
                              {data.netDaily < 0 ? '-' : '+'} {formatIDR(data.netDaily)}
                            </div>
                          </div>

                          {/* TRANSACTION ITEMS */}
                          {!isCollapsed && (
                            <div className="divide-y divide-white/5 animate-in fade-in duration-300">
                              {data.items.map(t => {
                                const isPemasukan = (t.kategori || "").toLowerCase().includes("pemasukan");
                                const isTransfer = t.dari_wallet_id && t.ke_wallet_id;

                                return (
                                  <div key={t.id} className="grid grid-cols-1 md:grid-cols-12 px-4 py-3 md:py-2.5 hover:bg-white/[0.01] transition-all group gap-2 md:gap-0 items-center">
                                    
                                    {/* Nama Transaksi & Kategori */}
                                    <div className="md:col-span-5 flex items-center gap-2.5 min-w-0">
                                      {t.foto_url && (
                                        <IconHint title="Lihat Foto Nota" description="Klik untuk membuka gambar ukuran penuh" align="left">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setPreviewImage({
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
                                              <button onClick={() => handleEdit(t)} className="text-amber-500/70 p-1"><Pencil size={14} /></button>
                                            </IconHint>
                                            <IconHint title="Hapus Catatan" description="Hapus transaksi & kembalikan saldo" align="right">
                                              <button onClick={() => handleDelete(t.id)} className="text-rose-500/70 p-1"><Trash2 size={14} /></button>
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
                                        <span className={`px-1.5 py-0.5 rounded border border-white/5 bg-white/5 truncate max-w-[60px] ${t.dari_wallet_id ? 'text-rose-400/80' : ''}`}>
                                          {wallets.find(w => w.id === t.dari_wallet_id)?.name || 'OUT'}
                                        </span>
                                        <ArrowRight size={10} className="opacity-30" />
                                        <span className={`px-1.5 py-0.5 rounded border border-white/5 bg-white/5 truncate max-w-[60px] ${t.ke_wallet_id ? 'text-emerald-400/80' : ''}`}>
                                          {wallets.find(w => w.id === t.ke_wallet_id)?.name || 'OUT'}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Nominal */}
                                    <div className="md:col-span-2 flex flex-col justify-center md:items-end md:text-right">
                                      <span className={`font-bold text-xs ${isTransfer ? 'text-indigo-300' : isPemasukan ? 'text-emerald-400' : 'text-rose-400'}`}>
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
                                        <button onClick={() => handleEdit(t)} className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 transition-all opacity-80 group-hover:opacity-100">
                                          <Pencil size={13} />
                                        </button>
                                      </IconHint>
                                      <IconHint title="Hapus Catatan" description="Hapus transaksi & kembalikan saldo" align="right">
                                        <button onClick={() => handleDelete(t.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition-all opacity-80 group-hover:opacity-100">
                                          <Trash2 size={13} />
                                        </button>
                                      </IconHint>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

              </div>
            );
          })
        ) : (
          <div className="py-12 text-center flex flex-col items-center gap-2 opacity-30 italic">
            <Calendar size={24} />
            <span className="text-[10px] uppercase font-bold tracking-widest">Kosong</span>
          </div>
        )}

        {/* --- TOMBOL SHOW MORE --- */}
        {olderTransactions.length > 0 && (
          <div className="py-4 flex justify-center border-t border-white/5 bg-white/[0.01]">
            <IconHint
              title={showAll ? 'Ringkas ke Hari Ini' : 'Tampilkan Semua Riwayat'}
              description="Buka atau tutup daftar transaksi hari-hari sebelumnya"
              position="top"
            >
              <button 
                onClick={() => setShowAll(!showAll)}
                className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-widest text-slate-500 hover:text-indigo-400 transition-all"
              >
                {showAll ? 'Sembunyikan' : `Riwayat Lain (${olderTransactions.length})`}
                <ChevronDown size={12} className={`${showAll ? 'rotate-180' : ''}`} />
              </button>
            </IconHint>
          </div>
        )}
      </div>

      {/* LIGHTBOX PREVIEW FOTO NOTA UKURAN PENUH */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full flex flex-col items-center gap-3"
          >
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              aria-label="Tutup foto"
              className="self-end flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 border border-slate-700 text-slate-200 hover:border-cyan-400"
            >
              <X size={18} />
            </button>
            <img
              src={previewImage.url}
              alt={previewImage.title}
              className="max-h-[80vh] w-auto max-w-full rounded-2xl border border-slate-700 object-contain shadow-2xl"
            />
            <div className="text-center">
              <p className="font-display text-sm font-bold text-slate-100">{previewImage.title}</p>
              {previewImage.timeLabel && (
                <p className="font-mono text-xs text-slate-400 mt-0.5">{previewImage.timeLabel}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionTable;