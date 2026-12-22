import React from 'react';
import { Archive, CalendarRange, Clock, ListOrdered, SlidersHorizontal } from 'lucide-react';
import IconHint from '../../IconHint';

const TableHeader = ({
  showAll,
  viewMode,
  setViewMode,
  setShowModal,
  onOpenBudget,
  onOpenMonthlyBudget,
}) => {
  return (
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

      <div className="flex items-center gap-2">
        {onOpenBudget && (
          <IconHint
            title="Batas Pengeluaran Harian"
            description="Atur target harian & alokasi % per subkategori"
            align="right"
          >
            <button
              type="button"
              onClick={onOpenBudget}
              aria-label="Atur batas pengeluaran harian"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-950/75 text-slate-300 hover:border-cyan-400 hover:text-cyan-300 transition-colors"
            >
              <SlidersHorizontal size={14} />
            </button>
          </IconHint>
        )}
        {onOpenMonthlyBudget && (
          <IconHint
            title="Batas Pengeluaran Bulanan"
            description="Atur target bulanan & alokasi % per subkategori"
            align="right"
          >
            <button
              type="button"
              onClick={onOpenMonthlyBudget}
              aria-label="Atur batas pengeluaran bulanan"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-950/75 text-indigo-300 hover:border-indigo-400 hover:text-indigo-200 transition-colors"
            >
              <CalendarRange size={14} />
            </button>
          </IconHint>
        )}
        <IconHint title="Catat Transaksi" description="Tambah pemasukan, pengeluaran, atau transfer baru" align="right">
          <button
            onClick={() => setShowModal(true)}
            className="bg-indigo-600 text-white px-4 py-1.5 rounded-xl text-[10px] font-black hover:bg-indigo-500 transition-all active:scale-95 shadow-lg shadow-indigo-500/10"
          >
            + CATAT
          </button>
        </IconHint>
      </div>
    </div>
  );
};

export default TableHeader;
