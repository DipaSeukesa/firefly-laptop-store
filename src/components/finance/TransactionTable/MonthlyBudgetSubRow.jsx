import React from 'react';
import { Lock } from 'lucide-react';
import { isDailySubcategory } from '../../../lib/financeCategories';
import SubcategoryIcon from '../assets/SubcategoryIcon';

const MonthlyBudgetSubRow = ({
  sub,
  accent,
  pct,
  lockMode,
  rpValue,
  pctValue,
  onToggleLock,
  onRpChange,
  onPctChange,
}) => {
  const isBoth = isDailySubcategory(sub);
  const isRpLocked = lockMode === 'rp';

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-xl border border-slate-800 bg-slate-950/70 p-3 sm:px-3 sm:py-2">
      {/* Baris 1 (Mobile) / Kiri (Desktop): Ikon + Nama Kategori + Badge */}
      <div className="flex items-center justify-between sm:justify-start gap-2.5 min-w-0 sm:flex-1">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="shrink-0">
            <SubcategoryIcon name={sub} percent={pct} size={30} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-100 leading-snug break-words sm:truncate">
              {sub}
            </div>
            <span
              className={`inline-block mt-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                isBoth
                  ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20'
                  : accent === 'toko'
                  ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                  : 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20'
              }`}
            >
              {isBoth ? 'Harian & Bulanan' : 'Bulanan'}
            </span>
          </div>
        </div>
      </div>

      {/* Baris 2 (Mobile) / Kanan (Desktop): Tombol Kunci + Input Nominal Rp + Input % */}
      <div className="flex items-center gap-2 w-full sm:w-auto sm:shrink-0 pt-1 sm:pt-0 border-t border-slate-800/70 sm:border-t-0">
        <button
          type="button"
          onClick={() => onToggleLock(sub)}
          title={
            isRpLocked
              ? 'Nominal Rp dikunci (klik untuk mengunci %)'
              : 'Persentase % dikunci (klik untuk mengunci Rp)'
          }
          className={`inline-flex items-center justify-center gap-1 shrink-0 rounded-lg border px-2.5 py-1.5 sm:px-2 sm:py-1 text-[10px] font-bold transition-colors ${
            isRpLocked
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300'
          }`}
        >
          <Lock size={10} />
          <span>{isRpLocked ? 'Rp' : '%'}</span>
        </button>

        <div
          className={`flex items-center flex-1 sm:flex-none min-w-0 rounded-lg border px-2.5 py-1.5 sm:px-2 sm:py-1 ${
            isRpLocked ? 'border-emerald-500/40 bg-slate-900' : 'border-slate-700 bg-slate-900'
          }`}
        >
          <span className="font-mono text-[10px] text-slate-400 mr-1.5 shrink-0">Rp</span>
          <input
            type="text"
            inputMode="numeric"
            aria-label={`Nominal ${sub}`}
            value={rpValue}
            onChange={(e) => onRpChange(sub, e.target.value)}
            className="w-full sm:w-20 min-w-0 bg-transparent text-right font-mono text-xs font-bold text-emerald-400 focus:outline-none"
          />
        </div>

        <div
          className={`flex items-center w-20 sm:w-auto shrink-0 rounded-lg border px-2.5 py-1.5 sm:px-2 sm:py-1 ${
            !isRpLocked ? 'border-indigo-500/40 bg-slate-900' : 'border-slate-700 bg-slate-900'
          }`}
        >
          <input
            type="number"
            min="0"
            max="100"
            step="0.1"
            aria-label={`Persentase ${sub}`}
            value={pctValue}
            onChange={(e) => onPctChange(sub, e.target.value)}
            className="w-full sm:w-11 min-w-0 bg-transparent text-right font-mono text-xs font-bold text-slate-100 focus:outline-none"
          />
          <span className="font-mono text-[11px] text-slate-400 ml-1 shrink-0">%</span>
        </div>
      </div>
    </div>
  );
};

export default MonthlyBudgetSubRow;
