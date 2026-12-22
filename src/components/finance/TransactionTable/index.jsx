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

const TransactionTable = ({
  transactions,
  wallets,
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
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [monthlyModalTarget, setMonthlyModalTarget] = useState(null); // { monthKey, monthLabel }
  const [budgetRowId, setBudgetRowId] = useState(null);
  const [monthlyRowIds, setMonthlyRowIds] = useState({});
  const [dailyBudget, setDailyBudget] = useState(() => {
    try {
      const saved = localStorage.getItem(BUDGET_STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_DAILY_BUDGET;
    } catch {
      return DEFAULT_DAILY_BUDGET;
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

        const dailyRow =
          rows.find((r) => r.budget_type === 'daily' || !r.budget_type) || null;
        if (dailyRow) {
          setBudgetRowId(dailyRow.id);
          const syncedDaily = {
            dailyLimit:
              Number(dailyRow.limit_budget) || DEFAULT_DAILY_BUDGET.dailyLimit,
            allocations: {
              ...DEFAULT_DAILY_BUDGET.allocations,
              ...(dailyRow.allocations || {}),
            },
          };
          setDailyBudget(syncedDaily);
          localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(syncedDaily));
        }

        const monthlyMap = {};
        const idMap = {};
        rows
          .filter((r) => r.budget_type === 'monthly' && r.month_key)
          .forEach((row) => {
            idMap[row.month_key] = row.id;
            monthlyMap[row.month_key] = {
              monthlyLimit:
                Number(row.limit_budget) || DEFAULT_MONTHLY_BUDGET.monthlyLimit,
              allocations: {
                ...DEFAULT_MONTHLY_BUDGET.allocations,
                ...(row.allocations || {}),
              },
            };
          });

        if (Object.keys(idMap).length > 0) {
          setMonthlyRowIds(idMap);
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

  const handleSaveBudget = async (nextBudget) => {
    setDailyBudget(nextBudget);
    try {
      localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(nextBudget));
    } catch {
      // Abaikan jika storage penuh
    }

    try {
      const payload = {
        budget_type: 'daily',
        month_key: null,
        limit_budget: Number(nextBudget.dailyLimit) || DEFAULT_DAILY_BUDGET.dailyLimit,
        allocations: nextBudget.allocations || DEFAULT_DAILY_BUDGET.allocations,
        updated_at: new Date().toISOString(),
      };

      if (budgetRowId) {
        const { error } = await supabase
          .from('finance_settings')
          .update(payload)
          .eq('id', budgetRowId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('finance_settings')
          .insert([payload])
          .select('id')
          .single();
        if (error) throw error;
        if (data?.id) setBudgetRowId(data.id);
      }
    } catch (err) {
      alert(
        `Pengaturan harian tersimpan di browser, tetapi gagal sinkron ke Supabase: ${err.message}`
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
        allocations: nextMonthly.allocations || DEFAULT_MONTHLY_BUDGET.allocations,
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
        onOpenBudget={() => setShowBudgetModal(true)}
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
                  onOpenMonthlyBudget={(mKey, mLabel) =>
                    setMonthlyModalTarget({ monthKey: mKey, monthLabel: mLabel })
                  }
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
                            dailyBudget={dailyBudget}
                          />

                          {!isCollapsed && (
                            <div className="divide-y divide-white/5 animate-in fade-in duration-300">
                              {filteredDayItems.map((t) => (
                                <TransactionRow
                                  key={t.id}
                                  t={t}
                                  wallets={wallets}
                                  handleEdit={handleEdit}
                                  handleDelete={handleDelete}
                                  onPreviewImage={setPreviewImage}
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
        isOpen={showBudgetModal}
        onClose={() => setShowBudgetModal(false)}
        budget={dailyBudget}
        onSaveBudget={handleSaveBudget}
      />

      <MonthlyBudgetModal
        isOpen={Boolean(monthlyModalTarget)}
        onClose={() => setMonthlyModalTarget(null)}
        monthKey={monthlyModalTarget?.monthKey}
        monthLabel={monthlyModalTarget?.monthLabel}
        budget={
          (monthlyModalTarget?.monthKey && monthlyBudgetsByMonth[monthlyModalTarget.monthKey]) ||
          DEFAULT_MONTHLY_BUDGET
        }
        onSaveBudget={handleSaveMonthlyBudget}
      />
    </div>
  );
};

export default TransactionTable;
