import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Lock, RotateCcw, SlidersHorizontal, Unlock, X } from 'lucide-react';
import { DAILY_AND_MONTHLY_SUBS } from '../../../lib/financeCategories';
import SubcategoryIcon from '../assets/SubcategoryIcon';

export const DEFAULT_DAILY_BUDGET = {
  dailyLimit: 100000,
  allocations: {
    'Makanan Pokok': 35,
    'Cemilan & Minuman': 10,
    Cemilan: 10,
    'Transport & Bensin': 15,
    'Tanggungan & Keluarga': 15,
    Tanggungan: 15,
    'Sedekah & Sosial': 10,
    'Ongkir & Packing': 5,
    'Bahan Servis & Konsumabel': 10,
  },
  rpLimits: {},
  locks: {},
  totalLocked: false,
};

export const BUDGET_STORAGE_KEY = 'firefly_daily_budgets_v2';

const DAILY_EXPENSE_SUBS = DAILY_AND_MONTHLY_SUBS;

const buildRpInputs = (limitVal, allocMap, savedRpLimits = {}) => {
  const limit = Number(limitVal) || 0;
  const next = {};
  DAILY_EXPENSE_SUBS.forEach((sub) => {
    if (savedRpLimits?.[sub] !== undefined && savedRpLimits?.[sub] !== null) {
      next[sub] = String(Math.round(Number(savedRpLimits[sub]) || 0));
    } else {
      const pct = Number(allocMap?.[sub] ?? 10);
      next[sub] = String(Math.round((limit * pct) / 100));
    }
  });
  return next;
};

const buildPctInputs = (allocMap) => {
  const next = {};
  DAILY_EXPENSE_SUBS.forEach((sub) => {
    const pct = Number(allocMap?.[sub] ?? 10);
    next[sub] = String(pct);
  });
  return next;
};

const buildInitialLocks = (savedLocks = {}, savedRpLimits = {}) => {
  const next = {};
  DAILY_EXPENSE_SUBS.forEach((sub) => {
    if (savedLocks?.[sub] === 'rp' || savedLocks?.[sub] === 'pct') {
      next[sub] = savedLocks[sub];
    } else if (savedRpLimits?.[sub] !== undefined) {
      next[sub] = 'rp';
    } else {
      next[sub] = 'pct';
    }
  });
  return next;
};

const applyAliases = (map, sub, val) => ({
  ...map,
  [sub]: val,
  ...(sub === 'Cemilan & Minuman' ? { Cemilan: val } : {}),
  ...(sub === 'Tanggungan & Keluarga' ? { Tanggungan: val } : {}),
});

const DailyBudgetModal = ({
  isOpen,
  onClose,
  monthKey,
  monthLabel,
  budget,
  onSaveBudget,
}) => {
  const [dailyLimit, setDailyLimit] = useState(
    String(budget?.dailyLimit || DEFAULT_DAILY_BUDGET.dailyLimit)
  );
  const [totalLocked, setTotalLocked] = useState(Boolean(budget?.totalLocked));
  const [allocations, setAllocations] = useState(
    budget?.allocations || DEFAULT_DAILY_BUDGET.allocations
  );
  const [locks, setLocks] = useState(() =>
    buildInitialLocks(budget?.locks, budget?.rpLimits)
  );
  const [rpInputs, setRpInputs] = useState(() =>
    buildRpInputs(
      budget?.dailyLimit || DEFAULT_DAILY_BUDGET.dailyLimit,
      budget?.allocations || DEFAULT_DAILY_BUDGET.allocations,
      budget?.rpLimits,
      budget?.locks
    )
  );
  const [pctInputs, setPctInputs] = useState(() =>
    buildPctInputs(budget?.allocations || DEFAULT_DAILY_BUDGET.allocations)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const limit = budget?.dailyLimit || DEFAULT_DAILY_BUDGET.dailyLimit;
      const alloc = budget?.allocations || DEFAULT_DAILY_BUDGET.allocations;
      setDailyLimit(String(limit));
      setTotalLocked(Boolean(budget?.totalLocked));
      setAllocations(alloc);
      setLocks(buildInitialLocks(budget?.locks, budget?.rpLimits));
      setRpInputs(buildRpInputs(limit, alloc, budget?.rpLimits));
      setPctInputs(buildPctInputs(alloc));
    }
  }, [isOpen, budget, monthKey]);

  if (!isOpen || typeof document === 'undefined') return null;

  const recomputePctAgainstTotal = (nextRpMap, totalVal) => {
    const nextAlloc = { ...allocations };
    const nextPct = { ...pctInputs };
    DAILY_EXPENSE_SUBS.forEach((key) => {
      if (locks[key] === 'pct') return;
      const rp = Number(nextRpMap[key]) || 0;
      const pct = totalVal > 0 ? Math.round((rp / totalVal) * 1000) / 10 : 0;
      nextAlloc[key] = pct;
      if (key === 'Cemilan & Minuman') nextAlloc.Cemilan = pct;
      if (key === 'Tanggungan & Keluarga') nextAlloc.Tanggungan = pct;
      nextPct[key] = String(pct);
    });
    setAllocations(nextAlloc);
    setPctInputs(nextPct);
  };

  const handleLimitChange = (rawVal) => {
    const cleaned = rawVal.replace(/[^0-9]/g, '');
    setDailyLimit(cleaned);
    setTotalLocked(true);

    const numLimit = Number(cleaned) || 0;
    const nextRp = { ...rpInputs };
    const nextAlloc = { ...allocations };
    const nextPct = { ...pctInputs };

    DAILY_EXPENSE_SUBS.forEach((sub) => {
      if (locks[sub] === 'rp') {
        const fixedRp = Number(nextRp[sub]) || 0;
        const pct = numLimit > 0 ? Math.round((fixedRp / numLimit) * 1000) / 10 : 0;
        nextAlloc[sub] = pct;
        if (sub === 'Cemilan & Minuman') nextAlloc.Cemilan = pct;
        if (sub === 'Tanggungan & Keluarga') nextAlloc.Tanggungan = pct;
        nextPct[sub] = String(pct);
      } else {
        const pct = Number(allocations[sub] ?? 10);
        nextRp[sub] = String(Math.round((numLimit * pct) / 100));
      }
    });

    setRpInputs(nextRp);
    setAllocations(nextAlloc);
    setPctInputs(nextPct);
  };

  const handlePctChange = (sub, rawPct) => {
    const nextLocks = applyAliases(locks, sub, 'pct');
    setLocks(nextLocks);
    setPctInputs((prev) => ({ ...prev, [sub]: rawPct }));

    const numPct = Math.max(0, Math.min(100, Number(rawPct) || 0));
    setAllocations((prev) => applyAliases(prev, sub, numPct));

    const numLimit = Number(dailyLimit) || 0;
    const nextRp = {
      ...rpInputs,
      [sub]: String(Math.round((numLimit * numPct) / 100)),
    };
    setRpInputs(nextRp);

    if (!totalLocked) {
      const sumTotal = DAILY_EXPENSE_SUBS.reduce(
        (sum, key) => sum + (Number(nextRp[key]) || 0),
        0
      );
      setDailyLimit(String(sumTotal));
    }
  };

  const handleRpChange = (sub, rawRp) => {
    const cleaned = rawRp.replace(/[^0-9]/g, '');
    const nextLocks = applyAliases(locks, sub, 'rp');
    setLocks(nextLocks);

    const nextRp = { ...rpInputs, [sub]: cleaned };
    setRpInputs(nextRp);

    const effectiveTotal = totalLocked
      ? Number(dailyLimit) || 0
      : DAILY_EXPENSE_SUBS.reduce((sum, key) => sum + (Number(nextRp[key]) || 0), 0);

    if (!totalLocked) {
      setDailyLimit(String(effectiveTotal));
    }

    const nextAlloc = { ...allocations };
    const nextPct = { ...pctInputs };
    DAILY_EXPENSE_SUBS.forEach((key) => {
      if (nextLocks[key] === 'rp' || (!totalLocked && effectiveTotal > 0)) {
        const rp = Number(nextRp[key]) || 0;
        const pct = effectiveTotal > 0 ? Math.round((rp / effectiveTotal) * 1000) / 10 : 0;
        nextAlloc[key] = pct;
        if (key === 'Cemilan & Minuman') nextAlloc.Cemilan = pct;
        if (key === 'Tanggungan & Keluarga') nextAlloc.Tanggungan = pct;
        nextPct[key] = String(pct);
      }
    });

    setAllocations(nextAlloc);
    setPctInputs(nextPct);
  };

  const toggleSubLock = (sub) => {
    const nextMode = locks[sub] === 'rp' ? 'pct' : 'rp';
    setLocks((prev) => applyAliases(prev, sub, nextMode));
  };

  const handleToggleTotalLock = () => {
    const nextLocked = !totalLocked;
    setTotalLocked(nextLocked);
    if (!nextLocked) {
      const sumTotal = DAILY_EXPENSE_SUBS.reduce(
        (sum, key) => sum + (Number(rpInputs[key]) || 0),
        0
      );
      setDailyLimit(String(sumTotal));
      recomputePctAgainstTotal(rpInputs, sumTotal);
    }
  };

  const handleResetRecommended = () => {
    const defLimit = DEFAULT_DAILY_BUDGET.dailyLimit;
    const defAlloc = DEFAULT_DAILY_BUDGET.allocations;
    setDailyLimit(String(defLimit));
    setTotalLocked(false);
    setAllocations(defAlloc);
    setLocks(buildInitialLocks({}, {}));
    setRpInputs(buildRpInputs(defLimit, defAlloc, {}, {}));
    setPctInputs(buildPctInputs(defAlloc));
  };

  const allocatedSum = DAILY_EXPENSE_SUBS.reduce(
    (sum, key) => sum + (Number(rpInputs[key]) || 0),
    0
  );
  const targetDiff = (Number(dailyLimit) || 0) - allocatedSum;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let rpLimits = {};
      DAILY_EXPENSE_SUBS.forEach((sub) => {
        const val = Math.max(0, Math.round(Number(rpInputs[sub]) || 0));
        rpLimits = applyAliases(rpLimits, sub, val);
      });

      await onSaveBudget(monthKey, {
        dailyLimit: Math.max(1000, Number(dailyLimit) || DEFAULT_DAILY_BUDGET.dailyLimit),
        allocations,
        rpLimits,
        locks,
        totalLocked,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl max-h-[90vh] overflow-y-auto relative"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 rounded-full bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
          aria-label="Tutup"
        >
          <X size={16} />
        </button>

        <div className="flex items-center gap-2 text-cyan-400">
          <SlidersHorizontal size={18} />
          <h3 className="font-display text-lg font-bold text-slate-50">
            Batas Harian {monthLabel ? `• ${monthLabel}` : ''}
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Pengaturan batas harian khusus bulan ini. Klik gembok pada subkategori untuk mengunci nominal <span className="text-emerald-400 font-semibold">Rp</span> atau <span className="text-cyan-300 font-semibold">%</span>.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-300">
                  Total Rekomendasi / Hari (Rp)
                </label>
                <button
                  type="button"
                  onClick={handleToggleTotalLock}
                  title={
                    totalLocked
                      ? 'Total dikunci manual (klik untuk mode otomatis ikut jumlah subkategori)'
                      : 'Total otomatis ikut jumlah subkategori (klik untuk mengunci total)'
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold border transition-colors ${
                    totalLocked
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                      : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {totalLocked ? <Lock size={10} /> : <Unlock size={10} />}
                  <span>{totalLocked ? 'Total Dikunci' : 'Total Auto'}</span>
                </button>
              </div>
              <input
                type="text"
                inputMode="numeric"
                value={dailyLimit}
                onChange={(e) => handleLimitChange(e.target.value)}
                placeholder="100000"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm font-bold text-cyan-400 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleResetRecommended}
              title="Pakai Rekomendasi Default"
              className="inline-flex h-[42px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs font-semibold text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
            >
              <RotateCcw size={14} />
              <span>Default</span>
            </button>
          </div>

          {totalLocked && (
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-[11px]">
              <span className="text-slate-400">
                Jumlah Subkategori:{' '}
                <strong className="font-mono text-slate-200">
                  Rp {allocatedSum.toLocaleString('id-ID')}
                </strong>
              </span>
              <span
                className={`font-mono font-bold ${
                  targetDiff < 0
                    ? 'text-rose-400'
                    : targetDiff > 0
                    ? 'text-amber-300'
                    : 'text-emerald-400'
                }`}
              >
                {targetDiff === 0
                  ? 'Pas 100%'
                  : targetDiff > 0
                  ? `Sisa Rp ${targetDiff.toLocaleString('id-ID')}`
                  : `Lebih Rp ${Math.abs(targetDiff).toLocaleString('id-ID')}`}
              </span>
            </div>
          )}

          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Batas Per Subkategori (Kunci Rp atau %)
            </div>
            {DAILY_EXPENSE_SUBS.map((sub) => {
              const pct = allocations[sub] ?? 10;
              const lockMode = locks[sub] || 'pct';
              const isRpLocked = lockMode === 'rp';

              return (
                <div
                  key={sub}
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <SubcategoryIcon name={sub} percent={pct} size={32} />
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {sub}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleSubLock(sub)}
                      title={
                        isRpLocked
                          ? 'Nominal Rp dikunci (klik untuk mengunci %)'
                          : 'Persentase % dikunci (klik untuk mengunci Rp)'
                      }
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition-colors ${
                        isRpLocked
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                      }`}
                    >
                      <Lock size={10} />
                      <span>{isRpLocked ? 'Rp' : '%'}</span>
                    </button>

                    <div
                      className={`flex items-center rounded-lg border px-2 py-1 ${
                        isRpLocked
                          ? 'border-emerald-500/40 bg-slate-900'
                          : 'border-slate-700 bg-slate-900'
                      }`}
                    >
                      <span className="font-mono text-[10px] text-slate-400 mr-1">Rp</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={rpInputs[sub] ?? ''}
                        onChange={(e) => handleRpChange(sub, e.target.value)}
                        className="w-20 bg-transparent text-right font-mono text-xs font-bold text-emerald-400 focus:outline-none"
                      />
                    </div>

                    <div
                      className={`flex items-center rounded-lg border px-2 py-1 ${
                        !isRpLocked
                          ? 'border-cyan-500/40 bg-slate-900'
                          : 'border-slate-700 bg-slate-900'
                      }`}
                    >
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={pctInputs[sub] ?? ''}
                        onChange={(e) => handlePctChange(sub, e.target.value)}
                        className="w-11 bg-transparent text-right font-mono text-xs font-bold text-slate-100 focus:outline-none"
                      />
                      <span className="font-mono text-[11px] text-slate-400 ml-0.5">%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-2xl bg-cyan-500 py-3 text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-cyan-400 transition-colors disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : `Simpan Batas Harian ${monthLabel || ''}`.trim()}
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default DailyBudgetModal;
