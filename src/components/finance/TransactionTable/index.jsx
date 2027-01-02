import React, { useState, useMemo, useEffect } from 'react';
import { Calendar, ChevronDown } from 'lucide-react';
import { supabase } from '../../../lib/supabase';
import IconHint from '../../IconHint';
import {
  getTodayWitaStr,
  groupTransactionsByMonthAndDay,
} from './formatters';
import TableHeader from './TableHeader';
import MonthlySummaryHeader from './MonthlySummaryHeader';
import DailySummaryHeader from './DailySummaryHeader';
import TransactionRow from './TransactionRow';
import ImagePreviewModal from './ImagePreviewModal';
import DailyBudgetModal, {
  BUDGET_STORAGE_KEY,
  DEFAULT_DAILY_BUDGET,
} from './DailyBudgetModal';
import MonthlyBudgetModal, {
  MONTHLY_BUDGET_STORAGE_KEY,
  DEFAULT_MONTHLY_BUDGET,
} from './MonthlyBudgetModal';
import BudgetStatusModal from './BudgetStatusModal';
import AssetArrivalModal from './AssetArrivalModal';

const TransactionTable = ({
  transactions,
  wallets,
  linkedAssetsByFinanceId = {},
  onRefreshAssets,
  setShowModal,
  handleEdit,
  handleDelete,
  viewMode = 'table',
  setViewMode,
  hasOlderMonths = false,
  loadingOlder = false,
  onLoadPreviousMonth,
}) => {
  const [showAll, setShowAll] = useState(false);
  const [collapsedDates, setCollapsedDates] = useState({});
  const [collapsedMonths, setCollapsedMonths] = useState({});
  const [activeDailySub, setActiveDailySub] = useState({});
  const [activeMonthlySub, setActiveMonthlySub] = useState({});
  const [previewImage, setPreviewImage] = useState(null);
  const [dailyModalTarget, setDailyModalTarget] = useState(null); // { monthKey, monthLabel }
  const [monthlyModalTarget, setMonthlyModalTarget] = useState(null); // { monthKey, monthLabel }
  const [statusModalPayload, setStatusModalPayload] = useState(null);
  const [arrivalTarget, setArrivalTarget] = useState(null);
  const [globalDailyRowId, setGlobalDailyRowId] = useState(null);
  const [dailyRowIds, setDailyRowIds] = useState({});
  const [monthlyRowIds, setMonthlyRowIds] = useState({});
  const [globalDailyFallback, setGlobalDailyFallback] = useState(DEFAULT_DAILY_BUDGET);
  const [dailyBudgetsByMonth, setDailyBudgetsByMonth] = useState(() => {
    try {
      const saved = localStorage.getItem(BUDGET_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [monthlyBudgetsByMonth, setMonthlyBudgetsByMonth] = useState(() => {
    try {
      const saved = localStorage.getItem(MONTHLY_BUDGET_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    let mounted = true;
    const loadBudgetSettings = async () => {
      try {
        const { data: rows, error } = await supabase
          .from('finance_settings')
          .select('*');

        if (!mounted || error || !Array.isArray(rows)) return;

        const unpackAllocations = (rawAlloc, defaultAlloc) => {
          const {
            __rpLimits,
            __locks,
            __totalLocked,
            __personalLimit,
            __tokoLimit,
            __personalTotalLocked,
            __tokoTotalLocked,
            ...cleanAlloc
          } = rawAlloc || {};
          return {
            allocations: { ...defaultAlloc, ...cleanAlloc },
            rpLimits: __rpLimits || {},
            locks: __locks || {},
            totalLocked: Boolean(__totalLocked),
            ...( __personalLimit !== undefined ? { personalLimit: Number(__personalLimit) } : {} ),
            ...( __tokoLimit !== undefined ? { tokoLimit: Number(__tokoLimit) } : {} ),
            ...( __personalTotalLocked !== undefined
              ? { personalTotalLocked: Boolean(__personalTotalLocked) }
              : {} ),
            ...( __tokoTotalLocked !== undefined
              ? { tokoTotalLocked: Boolean(__tokoTotalLocked) }
              : {} ),
          };
        };

        // Fallback global jika ada baris daily lama dengan month_key = null
        const legacyDailyRow =
          rows.find((r) => (r.budget_type === 'daily' || !r.budget_type) && !r.month_key) ||
          null;
        if (legacyDailyRow) {
          setGlobalDailyRowId(legacyDailyRow.id);
          const unpacked = unpackAllocations(
            legacyDailyRow.allocations,
            DEFAULT_DAILY_BUDGET.allocations
          );
          setGlobalDailyFallback({
            dailyLimit:
              Number(legacyDailyRow.limit_budget) || DEFAULT_DAILY_BUDGET.dailyLimit,
            ...unpacked,
          });
        }

        // Daily budgets per month_key
        const dailyMap = {};
        const dIdMap = {};
        rows
          .filter((r) => (r.budget_type === 'daily' || !r.budget_type) && r.month_key)
          .forEach((row) => {
            dIdMap[row.month_key] = row.id;
            const unpacked = unpackAllocations(
              row.allocations,
              DEFAULT_DAILY_BUDGET.allocations
            );
            dailyMap[row.month_key] = {
              dailyLimit:
                Number(row.limit_budget) || DEFAULT_DAILY_BUDGET.dailyLimit,
              ...unpacked,
            };
          });

        if (Object.keys(dIdMap).length > 0) {
          setDailyRowIds(dIdMap);
          setDailyBudgetsByMonth((prev) => {
            const merged = { ...prev, ...dailyMap };
            localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(merged));
            return merged;
          });
        }

        // Monthly budgets per month_key
        const monthlyMap = {};
        const mIdMap = {};
        rows
          .filter((r) => r.budget_type === 'monthly' && r.month_key)
          .forEach((row) => {
            mIdMap[row.month_key] = row.id;
            const unpacked = unpackAllocations(
              row.allocations,
              DEFAULT_MONTHLY_BUDGET.allocations
            );
            monthlyMap[row.month_key] = {
              monthlyLimit:
                Number(row.limit_budget) || DEFAULT_MONTHLY_BUDGET.monthlyLimit,
              ...unpacked,
            };
          });

        if (Object.keys(mIdMap).length > 0) {
          setMonthlyRowIds(mIdMap);
          setMonthlyBudgetsByMonth((prev) => {
            const merged = { ...prev, ...monthlyMap };
            localStorage.setItem(MONTHLY_BUDGET_STORAGE_KEY, JSON.stringify(merged));
            return merged;
          });
        }
      } catch {
        // Fallback aman ke localStorage jika kolom/tabel belum diperbarui
      }
    };
    loadBudgetSettings();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSaveBudget = async (targetMonthKey, nextBudget) => {
    if (!targetMonthKey) return;
    setDailyBudgetsByMonth((prev) => {
      const updated = { ...prev, [targetMonthKey]: nextBudget };
      try {
        localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Abaikan jika storage penuh
      }
      return updated;
    });

    try {
      const payload = {
        budget_type: 'daily',
        month_key: targetMonthKey,
        limit_budget: Number(nextBudget.dailyLimit) || DEFAULT_DAILY_BUDGET.dailyLimit,
        allocations: {
          ...(nextBudget.allocations || DEFAULT_DAILY_BUDGET.allocations),
          __rpLimits: nextBudget.rpLimits || {},
          __locks: nextBudget.locks || {},
          __personalLimit: Number(nextBudget.personalLimit) || DEFAULT_DAILY_BUDGET.personalLimit,
          __tokoLimit: Number(nextBudget.tokoLimit) || DEFAULT_DAILY_BUDGET.tokoLimit,
          __personalTotalLocked: Boolean(nextBudget.personalTotalLocked),
          __tokoTotalLocked: Boolean(nextBudget.tokoTotalLocked),
        },
        updated_at: new Date().toISOString(),
      };

      const existingId = dailyRowIds[targetMonthKey];
      if (existingId) {
        const { error } = await supabase
          .from('finance_settings')
          .update(payload)
          .eq('id', existingId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('finance_settings')
          .insert([payload])
          .select('id')
          .single();
        if (error) throw error;
        if (data?.id) {
          setDailyRowIds((prev) => ({ ...prev, [targetMonthKey]: data.id }));
        }
      }
    } catch (err) {
      alert(
        `Pengaturan harian (${targetMonthKey}) tersimpan di browser, tetapi gagal sinkron ke Supabase: ${err.message}`
      );
    }
  };

  const handleSaveMonthlyBudget = async (targetMonthKey, nextMonthly) => {
    if (!targetMonthKey) return;
    setMonthlyBudgetsByMonth((prev) => {
      const updated = { ...prev, [targetMonthKey]: nextMonthly };
      try {
        localStorage.setItem(MONTHLY_BUDGET_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Abaikan jika storage penuh
      }
      return updated;
    });

    try {
      const payload = {
        budget_type: 'monthly',
        month_key: targetMonthKey,
        limit_budget:
          Number(nextMonthly.monthlyLimit) || DEFAULT_MONTHLY_BUDGET.monthlyLimit,
        allocations: {
          ...(nextMonthly.allocations || DEFAULT_MONTHLY_BUDGET.allocations),
          __rpLimits: nextMonthly.rpLimits || {},
          __locks: nextMonthly.locks || {},
          __personalLimit: Number(nextMonthly.personalLimit) || DEFAULT_MONTHLY_BUDGET.personalLimit,
          __tokoLimit: Number(nextMonthly.tokoLimit) || DEFAULT_MONTHLY_BUDGET.tokoLimit,
          __personalTotalLocked: Boolean(nextMonthly.personalTotalLocked),
          __tokoTotalLocked: Boolean(nextMonthly.tokoTotalLocked),
        },
        updated_at: new Date().toISOString(),
      };

      const existingId = monthlyRowIds[targetMonthKey];
      if (existingId) {
        const { error } = await supabase
          .from('finance_settings')
          .update(payload)
          .eq('id', existingId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('finance_settings')
          .insert([payload])
          .select('id')
          .single();
        if (error) throw error;
        if (data?.id) {
          setMonthlyRowIds((prev) => ({ ...prev, [targetMonthKey]: data.id }));
        }
      }
    } catch (err) {
      alert(
        `Pengaturan bulanan (${targetMonthKey}) tersimpan di browser, tetapi gagal sinkron ke Supabase: ${err.message}\n\nPastikan kolom budget_type, month_key, dan monthly_limit sudah ditambahkan ke tabel finance_settings.`
      );
    }
  };

  const todayStr = getTodayWitaStr();
  const currentMonthKey = todayStr.slice(0, 7);
  const currentMonthLabel = new Date(todayStr).toLocaleString('id-ID', {
    month: 'long',
    year: 'numeric',
  });

  const sortedData = useMemo(
    () =>
      [...transactions].sort((a, b) => {
        const dateA = new Date(a.tanggal);
        const dateB = new Date(b.tanggal);
        if (dateB - dateA !== 0) return dateB - dateA;
        return b.id - a.id;
      }),
    [transactions]
  );

  const todayTransactions = sortedData.filter((t) => t.tanggal === todayStr);
  const olderTransactions = sortedData.filter((t) => t.tanggal !== todayStr);
  const dataToProcess = showAll ? sortedData : todayTransactions;

  const groupedTransactions = useMemo(
    () => groupTransactionsByMonthAndDay(dataToProcess),
    [dataToProcess]
  );

  // Total pengeluaran bulanan selalu dihitung dari seluruh transaksi di bulan tersebut
  const fullMonthlyGroups = useMemo(
    () => groupTransactionsByMonthAndDay(sortedData),
    [sortedData]
  );

  const availableMonths = useMemo(() => {
    const map = new Map();
    map.set(currentMonthKey, currentMonthLabel);
    Object.entries(fullMonthlyGroups).forEach(([label, mData]) => {
      if (mData?.monthKey) map.set(mData.monthKey, label);
    });
    Object.keys(monthlyBudgetsByMonth).forEach((k) => {
      if (!map.has(k)) {
        const d = new Date(`${k}-01`);
        if (!Number.isNaN(d.getTime())) {
          map.set(k, d.toLocaleString('id-ID', { month: 'long', year: 'numeric' }));
        }
      }
    });
    Object.keys(dailyBudgetsByMonth).forEach((k) => {
      if (!map.has(k)) {
        const d = new Date(`${k}-01`);
        if (!Number.isNaN(d.getTime())) {
          map.set(k, d.toLocaleString('id-ID', { month: 'long', year: 'numeric' }));
        }
      }
    });
    return Array.from(map.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([key, label]) => ({ key, label }));
  }, [currentMonthKey, currentMonthLabel, fullMonthlyGroups, monthlyBudgetsByMonth, dailyBudgetsByMonth]);

  const toggleDate = (date) => {
    setCollapsedDates((prev) => ({ ...prev, [date]: !prev[date] }));
  };

  const toggleMonth = (monthYear) => {
    setCollapsedMonths((prev) => ({ ...prev, [monthYear]: !prev[monthYear] }));
  };

  return (
    <div className="bg-slate-900 rounded-[1.5rem] border border-white/10 shadow-xl overflow-hidden backdrop-blur-sm">
      <TableHeader
        showAll={showAll}
        viewMode={viewMode}
        setViewMode={setViewMode}
        setShowModal={setShowModal}
        onOpenBudget={() =>
          setDailyModalTarget({ monthKey: currentMonthKey, monthLabel: currentMonthLabel })
        }
        onOpenMonthlyBudget={() =>
          setMonthlyModalTarget({ monthKey: currentMonthKey, monthLabel: currentMonthLabel })
        }
      />

      <div className="flex flex-col bg-slate-900/50">
        {Object.keys(groupedTransactions).length > 0 ? (
          Object.entries(groupedTransactions).map(([monthYear, monthData], index) => {
            const isMonthCollapsed = collapsedMonths[monthYear] ?? index !== 0;
            const fullMonth = fullMonthlyGroups[monthYear];
            const selectedMonthlySub = activeMonthlySub[monthYear];
            const monthKey = monthData.monthKey || currentMonthKey;
            const activeDailyBudget = dailyBudgetsByMonth[monthKey] || globalDailyFallback;
            const activeMonthBudget = monthlyBudgetsByMonth[monthKey] || DEFAULT_MONTHLY_BUDGET;

            return (
              <div key={monthYear} className="border-b border-white/5 last:border-none">
                <MonthlySummaryHeader
                  monthKey={monthKey}
                  monthYear={monthYear}
                  netMonthly={fullMonth ? fullMonth.netMonthly : monthData.netMonthly}
                  monthlyExpenseSubs={fullMonth ? fullMonth.expenseSubs : monthData.expenseSubs}
                  isMonthCollapsed={isMonthCollapsed}
                  onToggleMonth={toggleMonth}
                  activeSub={selectedMonthlySub}
                  onSelectSub={(nextSub) =>
                    setActiveMonthlySub((prev) => ({ ...prev, [monthYear]: nextSub }))
                  }
                  monthlyBudget={activeMonthBudget}
                  onOpenStatusDetail={setStatusModalPayload}
                />

                {/* DAFTAR HARI DI DALAM BULAN */}
                {!isMonthCollapsed && (
                  <div className="divide-y divide-white/[0.02] bg-slate-900/20 animate-in fade-in duration-200">
                    {Object.entries(monthData.days).map(([date, data]) => {
                      const isCollapsed = collapsedDates[date] ?? date !== todayStr;
                      const filteredDayItems = data.items.filter((t) => {
                        const tSub =
                          t.dari_wallet_id && t.ke_wallet_id
                            ? 'Fee Transfer'
                            : t.sub_kategori || t.kategori || 'Lainnya';
                        if (selectedMonthlySub && tSub !== selectedMonthlySub) return false;
                        const selectedDailySub = activeDailySub[date];
                        if (selectedDailySub && tSub !== selectedDailySub) return false;
                        return true;
                      });

                      if (selectedMonthlySub && filteredDayItems.length === 0) {
                        return null;
                      }

                      return (
                        <div key={date} className="flex flex-col">
                          <DailySummaryHeader
                            date={date}
                            todayStr={todayStr}
                            data={data}
                            isCollapsed={isCollapsed}
                            onToggleDate={toggleDate}
                            activeSub={activeDailySub[date]}
                            onSelectSub={(nextSub) =>
                              setActiveDailySub((prev) => ({ ...prev, [date]: nextSub }))
                            }
                            dailyBudget={activeDailyBudget}
                            onOpenStatusDetail={setStatusModalPayload}
                          />

                          {!isCollapsed && (
                            <div className="divide-y divide-white/5 animate-in fade-in duration-300">
                              {filteredDayItems.map((t) => (
                                <TransactionRow
                                  key={t.id}
                                  t={t}
                                  wallets={wallets}
                                  linkedAsset={linkedAssetsByFinanceId[t.id]}
                                  handleEdit={handleEdit}
                                  handleDelete={handleDelete}
                                  onPreviewImage={setPreviewImage}
                                  onConfirmArrival={setArrivalTarget}
                                />
                              ))}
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

        {/* TOMBOL SHOW MORE & MUAT BULAN SEBELUMNYA */}
        {(olderTransactions.length > 0 || hasOlderMonths) && (
          <div className="py-4 px-4 flex flex-wrap items-center justify-center gap-4 border-t border-white/5 bg-white/[0.01]">
            {olderTransactions.length > 0 && (
              <IconHint
                title={showAll ? 'Ringkas ke Hari Ini' : 'Tampilkan Semua Riwayat'}
                description="Buka atau tutup daftar transaksi hari-hari sebelumnya"
                position="top"
              >
                <button
                  type="button"
                  onClick={() => setShowAll(!showAll)}
                  className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-widest text-slate-500 hover:text-indigo-400 transition-all"
                >
                  {showAll ? 'Sembunyikan' : `Riwayat Lain (${olderTransactions.length})`}
                  <ChevronDown size={12} className={`${showAll ? 'rotate-180' : ''}`} />
                </button>
              </IconHint>
            )}

            {hasOlderMonths && onLoadPreviousMonth && (
              <IconHint
                title="Muat Bulan Sebelumnya"
                description="Ambil data transaksi 1 bulan sebelumnya dari database"
                position="top"
              >
                <button
                  type="button"
                  disabled={loadingOlder}
                  onClick={() => {
                    setShowAll(true);
                    onLoadPreviousMonth();
                  }}
                  className="flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-300 hover:bg-indigo-500/20 disabled:opacity-50 transition-all"
                >
                  {loadingOlder ? 'Memuat...' : 'Muat Bulan Sebelumnya'}
                </button>
              </IconHint>
            )}
          </div>
        )}
      </div>

      <ImagePreviewModal
        previewImage={previewImage}
        onClose={() => setPreviewImage(null)}
      />

      <DailyBudgetModal
        isOpen={Boolean(dailyModalTarget)}
        onClose={() => setDailyModalTarget(null)}
        monthKey={dailyModalTarget?.monthKey}
        monthLabel={dailyModalTarget?.monthLabel}
        availableMonths={availableMonths}
        onChangeMonth={(nextKey, nextLabel) =>
          setDailyModalTarget({ monthKey: nextKey, monthLabel: nextLabel })
        }
        budget={
          (dailyModalTarget?.monthKey && dailyBudgetsByMonth[dailyModalTarget.monthKey]) ||
          globalDailyFallback
        }
        onSaveBudget={handleSaveBudget}
      />

      <MonthlyBudgetModal
        isOpen={Boolean(monthlyModalTarget)}
        onClose={() => setMonthlyModalTarget(null)}
        monthKey={monthlyModalTarget?.monthKey}
        monthLabel={monthlyModalTarget?.monthLabel}
        availableMonths={availableMonths}
        onChangeMonth={(nextKey, nextLabel) =>
          setMonthlyModalTarget({ monthKey: nextKey, monthLabel: nextLabel })
        }
        budget={
          (monthlyModalTarget?.monthKey && monthlyBudgetsByMonth[monthlyModalTarget.monthKey]) ||
          DEFAULT_MONTHLY_BUDGET
        }
        onSaveBudget={handleSaveMonthlyBudget}
      />

      <BudgetStatusModal
        isOpen={Boolean(statusModalPayload)}
        onClose={() => setStatusModalPayload(null)}
        payload={statusModalPayload}
      />

      <AssetArrivalModal
        isOpen={Boolean(arrivalTarget)}
        asset={arrivalTarget}
        onClose={() => setArrivalTarget(null)}
        onConfirmed={onRefreshAssets}
      />
    </div>
  );
};

export default TransactionTable;
