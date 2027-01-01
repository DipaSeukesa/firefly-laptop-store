import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CalendarRange, Lock, RotateCcw, Store, Unlock, User, X } from 'lucide-react';
import {
  FINANCE_SUBCATEGORIES,
  isDailySubcategory,
} from '../../../lib/financeCategories';
import SubcategoryIcon from '../assets/SubcategoryIcon';

export const PERSONAL_MONTHLY_SUBS = FINANCE_SUBCATEGORIES.pribadi.Pengeluaran;
export const TOKO_MONTHLY_SUBS = FINANCE_SUBCATEGORIES.toko['pengeluaran operasional'];
const ALL_MONTHLY_SUBS = [...PERSONAL_MONTHLY_SUBS, ...TOKO_MONTHLY_SUBS];

export const DEFAULT_MONTHLY_BUDGET = {
  monthlyLimit: 3000000,
  personalLimit: 2000000,
  tokoLimit: 1000000,
  allocations: {
    // Pengeluaran Pribadi (100% dari personalLimit)
    'Makanan Pokok': 25,
    'Bahan Dapur & Sembako': 15,
    'Cemilan & Minuman': 6,
    Cemilan: 6,
    'Transport & Bensin': 10,
    'Tanggungan & Keluarga': 7,
    Tanggungan: 7,
    'Tanggungan Bulanan & Cicilan': 12,
    'Sedekah & Sosial': 5,
    'Pulsa, Kuota & Internet': 6,
    'Tagihan & Utilitas': 6,
    Tagihan: 6,
    'Kesehatan & Perawatan': 4,
    'Kebutuhan Sekunder': 2,
    'Hiburan & Hobi': 2,
    // Operasional Toko (100% dari tokoLimit)
    'Ongkir & Packing': 15,
    'Bahan Servis & Konsumabel': 35,
    'Listrik, Air & Internet Lab': 25,
    'Marketing & Iklan': 15,
    'Operasional Lainnya': 10,
  },
  rpLimits: {},
  locks: {},
  personalTotalLocked: false,
  tokoTotalLocked: false,
};

export const MONTHLY_BUDGET_STORAGE_KEY = 'firefly_monthly_budgets_v2';

const isTokoSub = (sub) => TOKO_MONTHLY_SUBS.includes(sub);

const buildRpInputs = (personalLim, tokoLim, allocMap, savedRpLimits = {}) => {
  const next = {};
  ALL_MONTHLY_SUBS.forEach((sub) => {
    if (savedRpLimits?.[sub] !== undefined && savedRpLimits?.[sub] !== null) {
      next[sub] = String(Math.round(Number(savedRpLimits[sub]) || 0));
    } else {
      const baseLimit = isTokoSub(sub) ? Number(tokoLim) || 0 : Number(personalLim) || 0;
      const pct = Number(allocMap?.[sub] ?? 10);
      next[sub] = String(Math.round((baseLimit * pct) / 100));
    }
  });
  return next;
};

const buildPctInputs = (allocMap) => {
  const next = {};
  ALL_MONTHLY_SUBS.forEach((sub) => {
    const pct = Number(allocMap?.[sub] ?? 10);
    next[sub] = String(pct);
  });
  return next;
};

const buildInitialLocks = (savedLocks = {}, savedRpLimits = {}) => {
  const next = {};
  ALL_MONTHLY_SUBS.forEach((sub) => {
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
  ...(sub === 'Tagihan & Utilitas' ? { Tagihan: val } : {}),
  ...(sub === 'Tanggungan & Keluarga' ? { Tanggungan: val } : {}),
});

const MonthlyBudgetModal = ({
  isOpen,
  onClose,
  monthKey,
  monthLabel,
  availableMonths = [],
  onChangeMonth,
  budget,
  onSaveBudget,
}) => {
  const initPersonal =
    budget?.personalLimit ||
    (budget?.monthlyLimit
      ? Math.round(Number(budget.monthlyLimit) * 0.67)
      : DEFAULT_MONTHLY_BUDGET.personalLimit);
  const initToko =
    budget?.tokoLimit ||
    (budget?.monthlyLimit
      ? Math.max(0, Number(budget.monthlyLimit) - initPersonal)
      : DEFAULT_MONTHLY_BUDGET.tokoLimit);

  const [personalLimit, setPersonalLimit] = useState(String(initPersonal));
  const [tokoLimit, setTokoLimit] = useState(String(initToko));
  const [personalTotalLocked, setPersonalTotalLocked] = useState(
    Boolean(budget?.personalTotalLocked ?? budget?.totalLocked)
  );
  const [tokoTotalLocked, setTokoTotalLocked] = useState(
    Boolean(budget?.tokoTotalLocked ?? budget?.totalLocked)
  );
  const [allocations, setAllocations] = useState(
    budget?.allocations || DEFAULT_MONTHLY_BUDGET.allocations
  );
  const [locks, setLocks] = useState(() =>
    buildInitialLocks(budget?.locks, budget?.rpLimits)
  );
  const [rpInputs, setRpInputs] = useState(() =>
    buildRpInputs(
      initPersonal,
      initToko,
      budget?.allocations || DEFAULT_MONTHLY_BUDGET.allocations,
      budget?.rpLimits
    )
  );
  const [pctInputs, setPctInputs] = useState(() =>
    buildPctInputs(budget?.allocations || DEFAULT_MONTHLY_BUDGET.allocations)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const pLim =
        budget?.personalLimit ||
        (budget?.monthlyLimit
          ? Math.round(Number(budget.monthlyLimit) * 0.67)
          : DEFAULT_MONTHLY_BUDGET.personalLimit);
      const tLim =
        budget?.tokoLimit ||
        (budget?.monthlyLimit
          ? Math.max(0, Number(budget.monthlyLimit) - pLim)
          : DEFAULT_MONTHLY_BUDGET.tokoLimit);
      const alloc = budget?.allocations || DEFAULT_MONTHLY_BUDGET.allocations;

      setPersonalLimit(String(pLim));
      setTokoLimit(String(tLim));
      setPersonalTotalLocked(Boolean(budget?.personalTotalLocked ?? budget?.totalLocked));
      setTokoTotalLocked(Boolean(budget?.tokoTotalLocked ?? budget?.totalLocked));
      setAllocations(alloc);
      setLocks(buildInitialLocks(budget?.locks, budget?.rpLimits));
      setRpInputs(buildRpInputs(pLim, tLim, alloc, budget?.rpLimits));
      setPctInputs(buildPctInputs(alloc));
    }
  }, [isOpen, budget, monthKey]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleGroupLimitChange = (group, rawVal) => {
    const cleaned = rawVal.replace(/[^0-9]/g, '');
    const numLimit = Number(cleaned) || 0;
    const subs = group === 'toko' ? TOKO_MONTHLY_SUBS : PERSONAL_MONTHLY_SUBS;

    if (group === 'toko') {
      setTokoLimit(cleaned);
      setTokoTotalLocked(true);
    } else {
      setPersonalLimit(cleaned);
      setPersonalTotalLocked(true);
    }

    const nextRp = { ...rpInputs };
    const nextAlloc = { ...allocations };
    const nextPct = { ...pctInputs };

    subs.forEach((sub) => {
      if (locks[sub] === 'rp') {
        const fixedRp = Number(nextRp[sub]) || 0;
        const pct = numLimit > 0 ? Math.round((fixedRp / numLimit) * 1000) / 10 : 0;
        nextAlloc[sub] = pct;
        if (sub === 'Cemilan & Minuman') nextAlloc.Cemilan = pct;
        if (sub === 'Tagihan & Utilitas') nextAlloc.Tagihan = pct;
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
    const group = isTokoSub(sub) ? 'toko' : 'personal';
    const subs = group === 'toko' ? TOKO_MONTHLY_SUBS : PERSONAL_MONTHLY_SUBS;
    const groupLimit = group === 'toko' ? Number(tokoLimit) || 0 : Number(personalLimit) || 0;
    const isGroupLocked = group === 'toko' ? tokoTotalLocked : personalTotalLocked;

    const nextLocks = applyAliases(locks, sub, 'pct');
    setLocks(nextLocks);
    setPctInputs((prev) => ({ ...prev, [sub]: rawPct }));

    const numPct = Math.max(0, Math.min(100, Number(rawPct) || 0));
    setAllocations((prev) => applyAliases(prev, sub, numPct));

    const nextRp = {
      ...rpInputs,
      [sub]: String(Math.round((groupLimit * numPct) / 100)),
    };
    setRpInputs(nextRp);

    if (!isGroupLocked) {
      const sumTotal = subs.reduce((sum, key) => sum + (Number(nextRp[key]) || 0), 0);
      if (group === 'toko') setTokoLimit(String(sumTotal));
      else setPersonalLimit(String(sumTotal));
    }
  };

  const handleRpChange = (sub, rawRp) => {
    const group = isTokoSub(sub) ? 'toko' : 'personal';
    const subs = group === 'toko' ? TOKO_MONTHLY_SUBS : PERSONAL_MONTHLY_SUBS;
    const isGroupLocked = group === 'toko' ? tokoTotalLocked : personalTotalLocked;

    const cleaned = rawRp.replace(/[^0-9]/g, '');
    const nextLocks = applyAliases(locks, sub, 'rp');
    setLocks(nextLocks);

    const nextRp = { ...rpInputs, [sub]: cleaned };
    setRpInputs(nextRp);

    const effectiveTotal = isGroupLocked
      ? (group === 'toko' ? Number(tokoLimit) : Number(personalLimit)) || 0
      : subs.reduce((sum, key) => sum + (Number(nextRp[key]) || 0), 0);

    if (!isGroupLocked) {
      if (group === 'toko') setTokoLimit(String(effectiveTotal));
      else setPersonalLimit(String(effectiveTotal));
    }

    const nextAlloc = { ...allocations };
    const nextPct = { ...pctInputs };
    subs.forEach((key) => {
      if (nextLocks[key] === 'rp' || (!isGroupLocked && effectiveTotal > 0)) {
        const rp = Number(nextRp[key]) || 0;
        const pct = effectiveTotal > 0 ? Math.round((rp / effectiveTotal) * 1000) / 10 : 0;
        nextAlloc[key] = pct;
        if (key === 'Cemilan & Minuman') nextAlloc.Cemilan = pct;
        if (key === 'Tagihan & Utilitas') nextAlloc.Tagihan = pct;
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

  const toggleGroupTotalLock = (group) => {
    const subs = group === 'toko' ? TOKO_MONTHLY_SUBS : PERSONAL_MONTHLY_SUBS;
    const nextLocked = group === 'toko' ? !tokoTotalLocked : !personalTotalLocked;
    if (group === 'toko') setTokoTotalLocked(nextLocked);
    else setPersonalTotalLocked(nextLocked);

    if (!nextLocked) {
      const sumTotal = subs.reduce((sum, key) => sum + (Number(rpInputs[key]) || 0), 0);
      if (group === 'toko') setTokoLimit(String(sumTotal));
      else setPersonalLimit(String(sumTotal));

      const nextAlloc = { ...allocations };
      const nextPct = { ...pctInputs };
      subs.forEach((key) => {
        if (locks[key] === 'pct') return;
        const rp = Number(rpInputs[key]) || 0;
        const pct = sumTotal > 0 ? Math.round((rp / sumTotal) * 1000) / 10 : 0;
        nextAlloc[key] = pct;
        if (key === 'Cemilan & Minuman') nextAlloc.Cemilan = pct;
        if (key === 'Tagihan & Utilitas') nextAlloc.Tagihan = pct;
        if (key === 'Tanggungan & Keluarga') nextAlloc.Tanggungan = pct;
        nextPct[key] = String(pct);
      });
      setAllocations(nextAlloc);
      setPctInputs(nextPct);
    }
  };

  const handleResetRecommended = () => {
    const pLim = DEFAULT_MONTHLY_BUDGET.personalLimit;
    const tLim = DEFAULT_MONTHLY_BUDGET.tokoLimit;
    const defAlloc = DEFAULT_MONTHLY_BUDGET.allocations;
    setPersonalLimit(String(pLim));
    setTokoLimit(String(tLim));
    setPersonalTotalLocked(false);
    setTokoTotalLocked(false);
    setAllocations(defAlloc);
    setLocks(buildInitialLocks({}, {}));
    setRpInputs(buildRpInputs(pLim, tLim, defAlloc, {}));
    setPctInputs(buildPctInputs(defAlloc));
  };

  const personalNum = Number(personalLimit) || 0;
  const tokoNum = Number(tokoLimit) || 0;
  const combinedTotal = personalNum + tokoNum;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let rpLimits = {};
      ALL_MONTHLY_SUBS.forEach((sub) => {
        const val = Math.max(0, Math.round(Number(rpInputs[sub]) || 0));
        rpLimits = applyAliases(rpLimits, sub, val);
      });

      await onSaveBudget(monthKey, {
        monthlyLimit: Math.max(10000, combinedTotal || DEFAULT_MONTHLY_BUDGET.monthlyLimit),
        personalLimit: personalNum,
        tokoLimit: tokoNum,
        allocations,
        rpLimits,
        locks,
        personalTotalLocked,
        tokoTotalLocked,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const renderSubRow = (sub, accent) => {
    const pct = allocations[sub] ?? 10;
    const isBoth = isDailySubcategory(sub);
    const lockMode = locks[sub] || 'pct';
    const isRpLocked = lockMode === 'rp';

    return (
      <div
        key={sub}
        className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <SubcategoryIcon name={sub} percent={pct} size={30} />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-100 truncate">{sub}</div>
            <span
              className={`inline-block mt-0.5 rounded px-1.5 py-0.5 text-[9.5px] font-bold ${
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
                : 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300'
            }`}
          >
            <Lock size={10} />
            <span>{isRpLocked ? 'Rp' : '%'}</span>
          </button>

          <div
            className={`flex items-center rounded-lg border px-2 py-1 ${
              isRpLocked ? 'border-emerald-500/40 bg-slate-900' : 'border-slate-700 bg-slate-900'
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
              !isRpLocked ? 'border-indigo-500/40 bg-slate-900' : 'border-slate-700 bg-slate-900'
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
  };

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-3 sm:p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto relative"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
          aria-label="Tutup"
        >
          <X size={16} />
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
          <div className="flex items-center gap-2 text-indigo-400">
            <CalendarRange size={18} />
            <h3 className="font-display text-lg font-bold text-slate-50">
              Batas Bulanan
            </h3>
          </div>
          {availableMonths.length > 0 && onChangeMonth && (
            <select
              value={monthKey || ''}
              onChange={(e) => {
                const found = availableMonths.find((m) => m.key === e.target.value);
                if (found) onChangeMonth(found.key, found.label);
              }}
              className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-indigo-300 focus:border-indigo-500 focus:outline-none"
            >
              {availableMonths.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          )}
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Dipisah antara <span className="text-rose-300 font-semibold">Pengeluaran Pribadi</span> dan{' '}
          <span className="text-amber-300 font-semibold">Operasional Toko</span> (pembelian aset stok tidak dibatasi sebagai beban operasional).
        </p>

        {/* Ringkasan Gabungan + Tombol Default */}
        <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Total Gabungan (Pribadi + Ops Toko)
            </span>
            <span className="font-mono text-base font-bold text-cyan-400">
              Rp {combinedTotal.toLocaleString('id-ID')}
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetRecommended}
            title="Pakai Rekomendasi Default"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-300 hover:border-indigo-400 hover:text-indigo-300"
          >
            <RotateCcw size={13} />
            <span>Default</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-5">
          {/* BAGIAN 1: PENGELUARAN PRIBADI */}
          <div className="rounded-2xl border border-rose-500/25 bg-rose-950/10 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-rose-300">
                <User size={15} />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Pengeluaran Pribadi
                </span>
              </div>
              <button
                type="button"
                onClick={() => toggleGroupTotalLock('personal')}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold border transition-colors ${
                  personalTotalLocked
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                    : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200'
                }`}
              >
                {personalTotalLocked ? <Lock size={10} /> : <Unlock size={10} />}
                <span>{personalTotalLocked ? 'Total Dikunci' : 'Total Auto'}</span>
              </button>
            </div>

            <div className="flex items-center rounded-xl border border-slate-700 bg-slate-950 px-3 py-2">
              <span className="font-mono text-xs text-slate-400 mr-2">Total Pribadi: Rp</span>
              <input
                type="text"
                inputMode="numeric"
                value={personalLimit}
                onChange={(e) => handleGroupLimitChange('personal', e.target.value)}
                className="flex-1 bg-transparent text-right font-mono text-sm font-bold text-rose-300 focus:outline-none"
              />
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {PERSONAL_MONTHLY_SUBS.map((sub) => renderSubRow(sub, 'personal'))}
            </div>
          </div>

          {/* BAGIAN 2: OPERASIONAL TOKO */}
          <div className="rounded-2xl border border-amber-500/25 bg-amber-950/10 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-300">
                <Store size={15} />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Operasional Toko
                </span>
              </div>
              <button
                type="button"
                onClick={() => toggleGroupTotalLock('toko')}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold border transition-colors ${
                  tokoTotalLocked
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                    : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200'
                }`}
              >
                {tokoTotalLocked ? <Lock size={10} /> : <Unlock size={10} />}
                <span>{tokoTotalLocked ? 'Total Dikunci' : 'Total Auto'}</span>
              </button>
            </div>

            <div className="flex items-center rounded-xl border border-slate-700 bg-slate-950 px-3 py-2">
              <span className="font-mono text-xs text-slate-400 mr-2">Total Ops Toko: Rp</span>
              <input
                type="text"
                inputMode="numeric"
                value={tokoLimit}
                onChange={(e) => handleGroupLimitChange('toko', e.target.value)}
                className="flex-1 bg-transparent text-right font-mono text-sm font-bold text-amber-300 focus:outline-none"
              />
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {TOKO_MONTHLY_SUBS.map((sub) => renderSubRow(sub, 'toko'))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-2xl bg-indigo-500 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-indigo-400 transition-colors disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : `Simpan Batas ${monthLabel || 'Bulanan'}`}
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default MonthlyBudgetModal;
