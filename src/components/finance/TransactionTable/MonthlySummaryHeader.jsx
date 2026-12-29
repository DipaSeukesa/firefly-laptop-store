import React from 'react';
import { CalendarRange, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { isDailySubcategory } from '../../../lib/financeCategories';
import IconHint from '../../IconHint';
import SubcategoryIcon from '../assets/SubcategoryIcon';
import { formatIDR } from './formatters';

const MonthlySummaryHeader = ({
  monthKey,
  monthYear,
  netMonthly,
  monthlyExpenseSubs = {},
  isMonthCollapsed,
  onToggleMonth,
  activeSub,
  onSelectSub,
  monthlyBudget,
  onOpenDailyBudget,
  onOpenMonthlyBudget,
}) => {
  const expenseEntries = Object.entries(monthlyExpenseSubs);
  const hasSubStrip = !isMonthCollapsed && expenseEntries.length > 0;
  const monthlyLimit = Number(monthlyBudget?.monthlyLimit) || 3000000;

  return (
    <>
      {/* SEPARATOR / HEADER BULANAN */}
      <div
        onClick={() => onToggleMonth(monthYear)}
        className="bg-slate-950/40 px-4 py-2.5 border-b border-white/5 flex justify-between items-center cursor-pointer hover:bg-slate-950/70 transition-colors group/month"
      >
        <div className="flex items-center gap-2">
          <ChevronDown
            size={14}
            className={`text-indigo-400 transition-transform duration-300 ${
              isMonthCollapsed ? '-rotate-90' : ''
            }`}
          />
          <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">
            {monthYear}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {onOpenDailyBudget && (
            <IconHint
              title={`Batas Harian • ${monthYear}`}
              description={`Atur batas pengeluaran harian khusus bulan ${monthYear}`}
              align="right"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenDailyBudget(monthKey, monthYear);
                }}
                aria-label={`Atur batas harian ${monthYear}`}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/90 text-cyan-300 hover:border-cyan-400 hover:text-cyan-200 transition-colors"
              >
                <SlidersHorizontal size={13} />
              </button>
            </IconHint>
          )}
          {onOpenMonthlyBudget && (
            <IconHint
              title={`Batas Bulanan • ${monthYear}`}
              description={`Atur batas pengeluaran bulanan khusus bulan ${monthYear}`}
              align="right"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenMonthlyBudget(monthKey, monthYear);
                }}
                aria-label={`Atur batas pengeluaran ${monthYear}`}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/90 text-indigo-300 hover:border-indigo-400 hover:text-indigo-200 transition-colors"
              >
                <CalendarRange size={13} />
              </button>
            </IconHint>
          )}
          <span
            className={`text-[9px] font-black px-2 py-0.5 rounded-md ${
              netMonthly >= 0
                ? 'text-emerald-400 bg-emerald-500/5'
                : 'text-rose-400 bg-rose-500/5'
            }`}
          >
            {netMonthly >= 0 ? '+' : '-'} {formatIDR(netMonthly)}
          </span>
        </div>
      </div>

      {/* STRIP ICON SUBKATEGORI PENGELUARAN BULANAN (DI BAWAH HEADER BULAN) */}
      {hasSubStrip && (
        <div className="flex flex-wrap items-center gap-2 px-4 md:px-6 py-2.5 border-b border-white/5 bg-indigo-950/15">
          {expenseEntries.map(([subName, subTotal]) => {
            const isSelectedSub = activeSub === subName;
            const allocPct = Number(monthlyBudget?.allocations?.[subName]) || 10;
            const savedRp = monthlyBudget?.rpLimits?.[subName];
            const subLimitRp = Math.max(
              1,
              savedRp !== undefined && savedRp !== null
                ? Math.round(Number(savedRp) || 0) || 1
                : Math.round((monthlyLimit * allocPct) / 100)
            );
            const usedPct = Math.round((Number(subTotal || 0) / subLimitRp) * 100);
            const scopeLabel = isDailySubcategory(subName)
              ? 'Total Bulanan (Harian & Bulanan)'
              : 'Pengeluaran Bulanan';

            return (
              <IconHint
                key={subName}
                title={`${subName} • ${usedPct}%`}
                description={`${scopeLabel}: ${formatIDR(subTotal)} / Batas ${formatIDR(subLimitRp)} (${allocPct}%). Klik untuk menyaring.`}
              >
                <button
                  type="button"
                  onClick={() => onSelectSub(isSelectedSub ? null : subName)}
                  aria-label={`${subName} bulanan: ${formatIDR(subTotal)} (${usedPct}%)`}
                  className={`flex items-center justify-center rounded-2xl p-1 border transition-all ${
                    isSelectedSub
                      ? 'border-indigo-400 bg-indigo-500/20 ring-2 ring-indigo-400/30 scale-105'
                      : 'border-slate-800 bg-slate-900/80 hover:border-indigo-500/50'
                  }`}
                >
                  <SubcategoryIcon name={subName} percent={usedPct} size={36} />
                </button>
              </IconHint>
            );
          })}
        </div>
      )}
    </>
  );
};

export default MonthlySummaryHeader;
