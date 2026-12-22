import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CalendarRange, RotateCcw, X } from 'lucide-react';
import {
  DAILY_AND_MONTHLY_SUBS,
  MONTHLY_ONLY_SUBS,
  isDailySubcategory,
} from '../../../lib/financeCategories';
import SubcategoryIcon from '../assets/SubcategoryIcon';

export const DEFAULT_MONTHLY_BUDGET = {
  monthlyLimit: 3000000,
  allocations: {
    // Khusus Bulanan (total 45%)
    'Pulsa, Kuota & Internet': 5,
    'Tagihan & Utilitas': 10,
    Tagihan: 10,
    'Listrik, Air & Internet Lab': 10,
    'Kesehatan & Perawatan': 5,
    'Kebutuhan Sekunder': 5,
    'Hiburan & Hobi': 3,
    'Marketing & Iklan': 4,
    'Operasional Lainnya': 3,
    // Harian & Bulanan (total 55%)
    'Makanan Pokok': 20,
    'Cemilan & Minuman': 5,
    Cemilan: 5,
    'Transport & Bensin': 8,
    'Tanggungan & Keluarga': 10,
    Tanggungan: 10,
    'Sedekah & Sosial': 5,
    'Ongkir & Packing': 3,
    'Bahan Servis & Konsumabel': 4,
  },
};

export const MONTHLY_BUDGET_STORAGE_KEY = 'firefly_monthly_budgets_v2';

const ALL_MONTHLY_SUBS = [...MONTHLY_ONLY_SUBS, ...DAILY_AND_MONTHLY_SUBS];

const buildRpInputs = (limitVal, allocMap) => {
  const limit = Number(limitVal) || 0;
  const next = {};
  ALL_MONTHLY_SUBS.forEach((sub) => {
    const pct = Number(allocMap?.[sub] ?? 5);
    next[sub] = String(Math.round((limit * pct) / 100));
  });
  return next;
};

const buildPctInputs = (allocMap) => {
  const next = {};
  ALL_MONTHLY_SUBS.forEach((sub) => {
    const pct = Number(allocMap?.[sub] ?? 5);
    next[sub] = String(pct);
  });
  return next;
};

const MonthlyBudgetModal = ({
  isOpen,
  onClose,
  monthKey,
  monthLabel,
  budget,
  onSaveBudget,
}) => {
  const [monthlyLimit, setMonthlyLimit] = useState(
    String(budget?.monthlyLimit || DEFAULT_MONTHLY_BUDGET.monthlyLimit)
  );
  const [allocations, setAllocations] = useState(
    budget?.allocations || DEFAULT_MONTHLY_BUDGET.allocations
  );
  const [rpInputs, setRpInputs] = useState(() =>
    buildRpInputs(
      budget?.monthlyLimit || DEFAULT_MONTHLY_BUDGET.monthlyLimit,
      budget?.allocations || DEFAULT_MONTHLY_BUDGET.allocations
    )
  );
  const [pctInputs, setPctInputs] = useState(() =>
    buildPctInputs(budget?.allocations || DEFAULT_MONTHLY_BUDGET.allocations)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const limit = budget?.monthlyLimit || DEFAULT_MONTHLY_BUDGET.monthlyLimit;
      const alloc = budget?.allocations || DEFAULT_MONTHLY_BUDGET.allocations;
      setMonthlyLimit(String(limit));
      setAllocations(alloc);
      setRpInputs(buildRpInputs(limit, alloc));
      setPctInputs(buildPctInputs(alloc));
    }
  }, [isOpen, budget, monthKey]);

  if (!isOpen || typeof document === 'undefined') return null;

  const updateWithAliases = (prev, sub, pct) => ({
    ...prev,
    [sub]: pct,
    ...(sub === 'Cemilan & Minuman' ? { Cemilan: pct } : {}),
    ...(sub === 'Tagihan & Utilitas' ? { Tagihan: pct } : {}),
    ...(sub === 'Tanggungan & Keluarga' ? { Tanggungan: pct } : {}),
  });

  const handleLimitChange = (rawVal) => {
    const cleaned = rawVal.replace(/[^0-9]/g, '');
    setMonthlyLimit(cleaned);
    const numLimit = Number(cleaned) || 0;
    setRpInputs(buildRpInputs(numLimit, allocations));
  };

  const handlePctChange = (sub, rawPct) => {
    setPctInputs((prev) => ({ ...prev, [sub]: rawPct }));
    const numPct = Math.max(0, Math.min(100, Number(rawPct) || 0));
    setAllocations((prev) => updateWithAliases(prev, sub, numPct));
    const numLimit = Number(monthlyLimit) || 0;
    setRpInputs((prev) => ({
      ...prev,
      [sub]: String(Math.round((numLimit * numPct) / 100)),
    }));
  };

  // Ubah lewat Rupiah (Rp) -> Total rekomendasi di atas otomatis menyesuaikan jumlah seluruh subkategori
  const handleRpChange = (sub, rawRp) => {
    const cleaned = rawRp.replace(/[^0-9]/g, '');
    const nextRpInputs = { ...rpInputs, [sub]: cleaned };
    setRpInputs(nextRpInputs);

    const newTotal = ALL_MONTHLY_SUBS.reduce(
      (sum, key) => sum + (Number(nextRpInputs[key]) || 0),
      0
    );
    setMonthlyLimit(String(newTotal));

    const nextAlloc = { ...allocations };
    const nextPctInputs = {};
    ALL_MONTHLY_SUBS.forEach((key) => {
      const rp = Number(nextRpInputs[key]) || 0;
      const pct = newTotal > 0 ? Math.round((rp / newTotal) * 1000) / 10 : 0;
      nextAlloc[key] = pct;
      if (key === 'Cemilan & Minuman') nextAlloc.Cemilan = pct;
      if (key === 'Tagihan & Utilitas') nextAlloc.Tagihan = pct;
      if (key === 'Tanggungan & Keluarga') nextAlloc.Tanggungan = pct;
      nextPctInputs[key] = String(pct);
    });

    setAllocations(nextAlloc);
    setPctInputs(nextPctInputs);
  };

  const handleResetRecommended = () => {
    setMonthlyLimit(String(DEFAULT_MONTHLY_BUDGET.monthlyLimit));
    setAllocations(DEFAULT_MONTHLY_BUDGET.allocations);
    setRpInputs(
      buildRpInputs(DEFAULT_MONTHLY_BUDGET.monthlyLimit, DEFAULT_MONTHLY_BUDGET.allocations)
    );
    setPctInputs(buildPctInputs(DEFAULT_MONTHLY_BUDGET.allocations));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveBudget(monthKey, {
        monthlyLimit: Math.max(
          10000,
          Number(monthlyLimit) || DEFAULT_MONTHLY_BUDGET.monthlyLimit
        ),
        allocations,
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

        <div className="flex items-center gap-2 text-indigo-400">
          <CalendarRange size={18} />
          <h3 className="font-display text-lg font-bold text-slate-50">
            Batas Bulanan {monthLabel ? `• ${monthLabel}` : ''}
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Pengaturan khusus bulan ini. Mengubah nominal Rp subkategori akan otomatis menyesuaikan total rekomendasi di atas.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Total Rekomendasi Pengeluaran / Bulan (Rp)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={monthlyLimit}
                onChange={(e) => handleLimitChange(e.target.value)}
                placeholder="3000000"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm font-bold text-indigo-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleResetRecommended}
              title="Pakai Rekomendasi Default"
              className="inline-flex h-[42px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs font-semibold text-slate-300 hover:border-indigo-400 hover:text-indigo-300"
            >
              <RotateCcw size={14} />
              <span>Default</span>
            </button>
          </div>

          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Batas Per Subkategori Bulanan (Isi Rp atau %)
            </div>
            {ALL_MONTHLY_SUBS.map((sub) => {
              const pct = allocations[sub] ?? 5;
              const isBoth = isDailySubcategory(sub);

              return (
                <div
                  key={sub}
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <SubcategoryIcon name={sub} percent={pct} size={32} />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 truncate">
                        {sub}
                      </div>
                      <span
                        className={`inline-block mt-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          isBoth
                            ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20'
                            : 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20'
                        }`}
                      >
                        {isBoth ? 'Harian & Bulanan' : 'Khusus Bulanan'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center rounded-lg border border-slate-700 bg-slate-900 px-2 py-1">
                      <span className="font-mono text-[10px] text-slate-400 mr-1">Rp</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={rpInputs[sub] ?? ''}
                        onChange={(e) => handleRpChange(sub, e.target.value)}
                        className="w-24 bg-transparent text-right font-mono text-xs font-bold text-emerald-400 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center rounded-lg border border-slate-700 bg-slate-900 px-2 py-1">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={pctInputs[sub] ?? ''}
                        onChange={(e) => handlePctChange(sub, e.target.value)}
                        className="w-12 bg-transparent text-right font-mono text-xs font-bold text-slate-100 focus:outline-none"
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
