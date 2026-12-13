import React from 'react';
import { Wallet, ChevronDown, TrendingUp, TrendingDown, Store, Eye, EyeOff } from 'lucide-react';
import IconHint from '../IconHint';

const maskRp = (val, show) =>
  show ? `Rp ${Number(val || 0).toLocaleString('id-ID')}` : 'Rp ********';

const FinanceHero = ({
  totalKekayaan,
  totalProfitAll,
  profitToko,
  profitLain,
  totalKeluarAll,
  keluarToko,
  keluarPribadi,
  omsetToko,
  showFinanceDetail,
  setShowFinanceDetail,
  showBalances = false,
  setShowBalances,
}) => {
  const isSurplus = totalProfitAll >= totalKeluarAll;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-6">
      {/* KIRI (5 KOLOM): TOTAL KEKAYAAN + DYNAMIC HEALTH PULSE */}
      <div className="lg:col-span-5 rounded-3xl border border-cyan-500/35 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/50 p-6 backdrop-blur-xl relative overflow-hidden flex flex-col justify-between min-h-[168px]">
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-400">
              Total Kekayaan (Uang + Aset)
            </span>
            <div className="flex items-center gap-2">
              {setShowBalances && (
                <IconHint
                  title={showBalances ? 'Sembunyikan Saldo' : 'Tampilkan Saldo'}
                  description="Sensor atau lihat semua nominal saldo & rincian"
                  align="right"
                >
                  <button
                    type="button"
                    onClick={() => setShowBalances((prev) => !prev)}
                    aria-label={showBalances ? 'Sembunyikan saldo' : 'Tampilkan saldo'}
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-950/75 text-slate-300 hover:border-cyan-400 hover:text-cyan-300 transition-colors"
                  >
                    {showBalances ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </IconHint>
              )}
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                  isSurplus
                    ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-400'
                    : 'border-rose-500/35 bg-rose-500/15 text-rose-400'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full animate-pulse ${
                    isSurplus ? 'bg-emerald-400' : 'bg-rose-400'
                  }`}
                />
                {isSurplus ? 'SURPLUS' : 'DEFISIT'}
              </span>
            </div>
          </div>

          <h2 className="font-mono text-3xl sm:text-4xl font-bold text-slate-50 mt-2 tracking-tight">
            {maskRp(totalKekayaan, showBalances)}
          </h2>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-1">
              <Store size={13} className="text-cyan-400" />
              Omset Bulan Ini:{' '}
              <strong className="font-mono text-slate-100">
                {maskRp(omsetToko, showBalances)}
              </strong>
            </span>
          </div>
        </div>
        <Wallet className="pointer-events-none absolute -right-4 -bottom-4 w-32 h-32 text-cyan-400/10 -rotate-12" />
      </div>

      {/* KANAN (7 KOLOM): PROFIT & PENGELUARAN INTERAKTIF */}
      <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* TOTAL PROFIT CARD */}
        <div
          onClick={() => setShowFinanceDetail(!showFinanceDetail)}
          className={`cursor-pointer transition-all duration-300 rounded-3xl p-6 border backdrop-blur-xl flex flex-col justify-between ${
            showFinanceDetail
              ? 'bg-emerald-950/30 border-emerald-500/50'
              : 'bg-slate-900/80 border-slate-800 hover:border-emerald-500/40'
          }`}
        >
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <p className="inline-flex items-center gap-1.5 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <TrendingUp size={14} className="text-emerald-400" />
                Profit (Bulan Ini)
              </p>
              <ChevronDown
                size={15}
                className={`text-slate-400 transition-transform ${
                  showFinanceDetail ? 'rotate-180' : ''
                }`}
              />
            </div>
            <h3 className="font-mono text-2xl sm:text-3xl font-bold text-emerald-400 mt-1">
              {maskRp(totalProfitAll, showBalances)}
            </h3>
          </div>

          {showFinanceDetail ? (
            <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Profit Toko</span>
                <span className="font-mono text-emerald-400 font-bold">
                  {maskRp(profitToko, showBalances)}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Pribadi / Lain</span>
                <span className="font-mono text-emerald-300 font-bold">
                  {maskRp(profitLain, showBalances)}
                </span>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-400">Klik untuk rincian profit toko & pribadi</p>
          )}
        </div>

        {/* TOTAL PENGELUARAN CARD */}
        <div
          onClick={() => setShowFinanceDetail(!showFinanceDetail)}
          className={`cursor-pointer transition-all duration-300 rounded-3xl p-6 border backdrop-blur-xl flex flex-col justify-between ${
            showFinanceDetail
              ? 'bg-rose-950/30 border-rose-500/50'
              : 'bg-slate-900/80 border-slate-800 hover:border-rose-500/40'
          }`}
        >
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <p className="inline-flex items-center gap-1.5 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <TrendingDown size={14} className="text-rose-400" />
                Pengeluaran (Bulan Ini)
              </p>
              <ChevronDown
                size={15}
                className={`text-slate-400 transition-transform ${
                  showFinanceDetail ? 'rotate-180' : ''
                }`}
              />
            </div>
            <h3 className="font-mono text-2xl sm:text-3xl font-bold text-rose-400 mt-1">
              {maskRp(totalKeluarAll, showBalances)}
            </h3>
          </div>

          {showFinanceDetail ? (
            <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Operasional Toko</span>
                <span className="font-mono text-rose-400 font-bold">
                  {maskRp(keluarToko, showBalances)}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Pribadi</span>
                <span className="font-mono text-rose-300 font-bold">
                  {maskRp(keluarPribadi, showBalances)}
                </span>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-400">Klik untuk rincian operasional & pribadi</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default FinanceHero;
