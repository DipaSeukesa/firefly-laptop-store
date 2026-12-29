import React from 'react';
import { ChevronDown, TrendingDown, TrendingUp } from 'lucide-react';
import { isDailySubcategory } from '../../../lib/financeCategories';
import IconHint from '../../IconHint';
import SubcategoryIcon from '../assets/SubcategoryIcon';
import { formatIDR, getDayName } from './formatters';

const DailySummaryHeader = ({
  date,
  todayStr,
  data,
  isCollapsed,
  onToggleDate,
  activeSub,
  onSelectSub,
  dailyBudget,
}) => {
  const expenseEntries = Object.entries(data.expenseSubs || {}).filter(([subName]) =>
    isDailySubcategory(subName)
  );
  const hasSubStrip = !isCollapsed && expenseEntries.length > 0;

  return (
    <>
      {/* STICKY DATE HEADER: HANYA NET SAJA */}
      <div
        onClick={() => onToggleDate(date)}
        className="sticky top-0 z-10 bg-slate-800/90 backdrop-blur-md px-4 md:px-6 py-3 border-b border-white/5 flex justify-between items-center cursor-pointer hover:bg-slate-800 transition-colors group/header"
      >
        <div className="flex items-center gap-3">
          <ChevronDown
            size={16}
            className={`text-slate-500 transition-transform duration-300 ${
              isCollapsed ? '-rotate-90' : ''
            }`}
          />
          <div className="flex flex-col">
            <span className="text-[11px] font-black text-white uppercase tracking-wider leading-none">
              {date === todayStr ? 'Hari Ini' : getDayName(date)}
            </span>
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter mt-1">
              {new Date(date).toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              })}
            </span>
          </div>
        </div>

        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[10px] font-black transition-all ${
            data.netDaily >= 0
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
          }`}
        >
          {data.netDaily >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          <span className="opacity-60 text-[8px] uppercase tracking-tighter hidden md:inline">
            Net
          </span>
          {data.netDaily < 0 ? '-' : '+'} {formatIDR(data.netDaily)}
        </div>
      </div>

      {/* STRIP ICON SUBKATEGORI PENGELUARAN MINIMALIS (HANYA SAAT HARI DIBUKA) */}
      {hasSubStrip && (
        <div className="flex flex-wrap items-center gap-2 px-4 md:px-6 py-2 border-b border-white/5 bg-slate-950/35">
          {expenseEntries.map(([subName, subTotal]) => {
            const isSelectedSub = activeSub === subName;
            const dailyLimit = Number(dailyBudget?.dailyLimit) || 100000;
            const allocPct = Number(dailyBudget?.allocations?.[subName]) || 15;
            const savedRp = dailyBudget?.rpLimits?.[subName];
            const subLimitRp = Math.max(
              1,
              savedRp !== undefined && savedRp !== null
                ? Math.round(Number(savedRp) || 0) || 1
                : Math.round((dailyLimit * allocPct) / 100)
            );
            const usedPct = Math.round((Number(subTotal || 0) / subLimitRp) * 100);

            return (
              <IconHint
                key={subName}
                title={`${subName} (${usedPct}%)`}
                description={`Terpakai ${formatIDR(subTotal)} / Batas ${formatIDR(subLimitRp)} (${allocPct}%). Klik untuk menyaring.`}
              >
                <button
                  type="button"
                  onClick={() => onSelectSub(isSelectedSub ? null : subName)}
                  aria-label={`${subName}: ${formatIDR(subTotal)} (${usedPct}%)`}
                  className={`flex items-center justify-center rounded-2xl p-1 border transition-all ${
                    isSelectedSub
                      ? 'border-cyan-400 bg-cyan-500/20 ring-2 ring-cyan-400/30 scale-105'
                      : 'border-slate-800 bg-slate-900/80 hover:border-slate-600'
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

export default DailySummaryHeader;
