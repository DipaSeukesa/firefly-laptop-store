import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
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
};

export const BUDGET_STORAGE_KEY = 'firefly_daily_budget_v1';

const DAILY_EXPENSE_SUBS = DAILY_AND_MONTHLY_SUBS;

const buildRpInputs = (limitVal, allocMap) => {
  const limit = Number(limitVal) || 0;
  const next = {};
  DAILY_EXPENSE_SUBS.forEach((sub) => {
    const pct = Number(allocMap?.[sub] ?? 10);
    next[sub] = String(Math.round((limit * pct) / 100));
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

const DailyBudgetModal = ({ isOpen, onClose, budget, onSaveBudget }) => {
  const [dailyLimit, setDailyLimit] = useState(
    String(budget?.dailyLimit || DEFAULT_DAILY_BUDGET.dailyLimit)
  );
  const [allocations, setAllocations] = useState(
    budget?.allocations || DEFAULT_DAILY_BUDGET.allocations
  );
  const [rpInputs, setRpInputs] = useState(() =>
    buildRpInputs(
      budget?.dailyLimit || DEFAULT_DAILY_BUDGET.dailyLimit,
      budget?.allocations || DEFAULT_DAILY_BUDGET.allocations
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
      setAllocations(alloc);
      setRpInputs(buildRpInputs(limit, alloc));
      setPctInputs(buildPctInputs(alloc));
    }
  }, [isOpen, budget]);

  if (!isOpen || typeof document === 'undefined') return null;

  const updateWithAliases = (prev, sub, pct) => ({
    ...prev,
    [sub]: pct,
    ...(sub === 'Cemilan & Minuman' ? { Cemilan: pct } : {}),
    ...(sub === 'Tanggungan & Keluarga' ? { Tanggungan: pct } : {}),
  });

  const handleLimitChange = (rawVal) => {
    const cleaned = rawVal.replace(/[^0-9]/g, '');
    setDailyLimit(cleaned);
    const numLimit = Number(cleaned) || 0;
    setRpInputs(buildRpInputs(numLimit, allocations));
  };

  // Ubah lewat Persentase (%) -> Rupiah subkategori mengikuti total saat ini
  const handlePctChange = (sub, rawPct) => {
    setPctInputs((prev) => ({ ...prev, [sub]: rawPct }));
    const numPct = Math.max(0, Math.min(100, Number(rawPct) || 0));
    setAllocations((prev) => updateWithAliases(prev, sub, numPct));
    const numLimit = Number(dailyLimit) || 0;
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

    const newTotal = DAILY_EXPENSE_SUBS.reduce(
      (sum, key) => sum + (Number(nextRpInputs[key]) || 0),
      0
    );
    setDailyLimit(String(newTotal));

    const nextAlloc = { ...allocations };
    const nextPctInputs = {};
    DAILY_EXPENSE_SUBS.forEach((key) => {
      const rp = Number(nextRpInputs[key]) || 0;
      const pct = newTotal > 0 ? Math.round((rp / newTotal) * 1000) / 10 : 0;
      nextAlloc[key] = pct;
      if (key === 'Cemilan & Minuman') nextAlloc.Cemilan = pct;
      if (key === 'Tanggungan & Keluarga') nextAlloc.Tanggungan = pct;
      nextPctInputs[key] = String(pct);
    });

    setAllocations(nextAlloc);
    setPctInputs(nextPctInputs);
  };

  const handleResetRecommended = () => {
    setDailyLimit(String(DEFAULT_DAILY_BUDGET.dailyLimit));
    setAllocations(DEFAULT_DAILY_BUDGET.allocations);
    setRpInputs(
      buildRpInputs(DEFAULT_DAILY_BUDGET.dailyLimit, DEFAULT_DAILY_BUDGET.allocations)
    );
    setPctInputs(buildPctInputs(DEFAULT_DAILY_BUDGET.allocations));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveBudget({
        dailyLimit: Math.max(1000, Number(dailyLimit) || DEFAULT_DAILY_BUDGET.dailyLimit),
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

        <div className="flex items-center gap-2 text-cyan-400">
          <SlidersHorizontal size={18} />
          <h3 className="font-display text-lg font-bold text-slate-50">
            Pengaturan Batas Harian
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Khusus subkategori pengeluaran harian. Mengubah nominal Rp subkategori akan otomatis menyesuaikan total rekomendasi di atas.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Total Rekomendasi Pengeluaran / Hari (Rp)
              </label>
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

          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Batas Per Subkategori (Isi Rp atau %)
            </div>
            {DAILY_EXPENSE_SUBS.map((sub) => {
              const pct = allocations[sub] ?? 10;
              return (
                <div
                  key={sub}
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <SubcategoryIcon name={sub} percent={pct} size={32} />
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {sub}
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
                        className="w-20 bg-transparent text-right font-mono text-xs font-bold text-emerald-400 focus:outline-none"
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
            className="w-full rounded-2xl bg-cyan-500 py-3 text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-cyan-400 transition-colors disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan ke Supabase'}
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default DailyBudgetModal;
