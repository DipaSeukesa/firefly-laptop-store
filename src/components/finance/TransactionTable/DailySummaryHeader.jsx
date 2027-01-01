import React from 'react';
import { ChevronDown, TrendingDown, TrendingUp } from 'lucide-react';
import {
  DAILY_AND_MONTHLY_SUBS,
  FINANCE_SUBCATEGORIES,
  isDailySubcategory,
} from '../../../lib/financeCategories';
import IconHint from '../../IconHint';
import SubcategoryIcon from '../assets/SubcategoryIcon';
import { GroupRingIcon } from './BudgetStatusModal';
import { formatIDR, getDayName } from './formatters';

const TOKO_OPS_SET = new Set(
  FINANCE_SUBCATEGORIES.toko['pengeluaran operasional'].map((s) => s.toLowerCase())
);
const PERSONAL_DAILY_SUBS = DAILY_AND_MONTHLY_SUBS.filter(
  (s) => !TOKO_OPS_SET.has(s.toLowerCase())
);
const TOKO_DAILY_SUBS = DAILY_AND_MONTHLY_SUBS.filter((s) =>
  TOKO_OPS_SET.has(s.toLowerCase())
);

const DailySummaryHeader = ({
  date,
  todayStr,
  data,
  isCollapsed,
  onToggleDate,
  activeSub,
  onSelectSub,
  dailyBudget,
  onOpenStatusDetail,
}) => {
  // Hanya subkategori harian (exclude bulanan seperti Bensin, Pulsa, Tagihan, Listrik)
  const expenseEntries = Object.entries(data.expenseSubs || {}).filter(([subName]) =>
    isDailySubcategory(subName)
  );
  const hasSubStrip = !isCollapsed && expenseEntries.length > 0;
  const dailyLimit = Number(dailyBudget?.dailyLimit) || 100000;
  const personalLimit = Number(dailyBudget?.personalLimit) || Math.round(dailyLimit * 0.7);
  const tokoLimit = Number(dailyBudget?.tokoLimit) || Math.round(dailyLimit * 0.3);

  const buildDailyGroupSummary = (groupType) => {
    const subs = groupType === 'toko' ? TOKO_DAILY_SUBS : PERSONAL_DAILY_SUBS;
    const totalLim = groupType === 'toko' ? tokoLimit : personalLimit;
    let totalSpent = 0;

    const items = subs.map((subName) => {
      const spent = Number(data.expenseSubs?.[subName] || 0);
      totalSpent += spent;
      const allocPct = Number(dailyBudget?.allocations?.[subName]) || 20;
      const savedRp = dailyBudget?.rpLimits?.[subName];
      const limit = Math.max(
        1,
        savedRp !== undefined && savedRp !== null
          ? Math.round(Number(savedRp) || 0) || 1
          : Math.round((totalLim * allocPct) / 100)
      );
      const pct = Math.round((spent / limit) * 100);
      return { name: subName, spent, limit, pct };
    });

    const totalPct = totalLim > 0 ? Math.round((totalSpent / totalLim) * 100) : 0;
    return { totalSpent, totalLimit: totalLim, totalPct, items };
  };

  const personalSum = buildDailyGroupSummary('personal');
  const tokoSum = buildDailyGroupSummary('toko');
  const dateLabel =
    date === todayStr
      ? 'Hari Ini'
      : new Date(date).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        });

  return (
    <>
      {/* STICKY DATE HEADER: HANYA NET + 2 IKON RING TOTAL HARIAN */}
      <div
        onClick={() => onToggleDate(date)}
        className="sticky top-0 z-10 bg-slate-800/90 backdrop-blur-md px-4 md:px-6 py-3 border-b border-white/5 flex justify-between items-center gap-2 cursor-pointer hover:bg-slate-800 transition-colors group/header"
      >
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <ChevronDown
            size={16}
            className={`text-slate-500 transition-transform duration-300 shrink-0 ${
              isCollapsed ? '-rotate-90' : ''
            }`}
          />
          <div className="flex flex-col min-w-0">
            <span className="text-[11px] font-black text-white uppercase tracking-wider leading-none truncate">
              {date === todayStr ? 'Hari Ini' : getDayName(date)}
            </span>
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter mt-1 truncate">
              {new Date(date).toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              })}
            </span>
          </div>

          {/* 2 Ikon Ring Total Harian (khusus pengeluaran harian Pribadi & Ops Toko) */}
          <div className="flex items-center gap-1 ml-1">
            <IconHint
              title={`Harian Pribadi • ${personalSum.totalPct}%`}
              description={`${formatIDR(personalSum.totalSpent)} / Batas ${formatIDR(personalSum.totalLimit)}. Klik untuk rincian.`}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenStatusDetail?.({
                    title: 'Pengeluaran Harian Pribadi',
                    subtitle: dateLabel,
                    groupType: 'personal',
                    ...personalSum,
                  });
                }}
                aria-label={`Rincian harian pribadi ${dateLabel}`}
                className="rounded-full p-0.5 hover:bg-white/10 transition-colors"
              >
                <GroupRingIcon type="personal" percent={personalSum.totalPct} size={25} />
              </button>
            </IconHint>

            <IconHint
              title={`Harian Ops Toko • ${tokoSum.totalPct}%`}
              description={`${formatIDR(tokoSum.totalSpent)} / Batas ${formatIDR(tokoSum.totalLimit)}. Klik untuk rincian.`}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenStatusDetail?.({
                    title: 'Operasional Toko Harian',
                    subtitle: dateLabel,
                    groupType: 'toko',
                    ...tokoSum,
                  });
                }}
                aria-label={`Rincian harian operasional toko ${dateLabel}`}
                className="rounded-full p-0.5 hover:bg-white/10 transition-colors"
              >
                <GroupRingIcon type="toko" percent={tokoSum.totalPct} size={25} />
              </button>
            </IconHint>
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
            const isTokoExpense = TOKO_OPS_SET.has(subName.trim().toLowerCase());
            const groupLimit = isTokoExpense ? tokoLimit : personalLimit;
            const allocPct = Number(dailyBudget?.allocations?.[subName]) || 20;
            const savedRp = dailyBudget?.rpLimits?.[subName];
            const subLimitRp = Math.max(
              1,
              savedRp !== undefined && savedRp !== null
                ? Math.round(Number(savedRp) || 0) || 1
                : Math.round((groupLimit * allocPct) / 100)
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
