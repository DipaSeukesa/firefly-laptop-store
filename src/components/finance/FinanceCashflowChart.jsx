import React, { useMemo, useState } from 'react';
import { BarChart3, TrendingDown, TrendingUp } from 'lucide-react';
import IconHint from '../IconHint';

const formatShortRp = (val) => {
  const num = Number(val) || 0;
  if (Math.abs(num) >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}jt`;
  if (Math.abs(num) >= 1_000) return `${Math.round(num / 1_000)}rb`;
  return `${num}`;
};

const formatFullRp = (val) =>
  `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

const FinanceCashflowChart = ({ transactions = [], wallets = [], showBalances = false }) => {
  const [rangeMode, setRangeMode] = useState('monthly'); // 'monthly' | 'daily'
  const [selectedIdx, setSelectedIdx] = useState(null);

  const chartSeries = useMemo(() => {
    const now = new Date();
    const buckets = [];

    if (rangeMode === 'monthly') {
      for (let i = 5; i >= 0; i -= 1) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${d.getMonth()}`;
        const label = d.toLocaleDateString('id-ID', { month: 'short' });
        buckets.push({ key, label, masuk: 0, keluar: 0 });
      }

      transactions.forEach((t) => {
        const d = new Date(t.tanggal);
        if (Number.isNaN(d.getTime())) return;
        const key = `${d.getFullYear()}-${d.getMonth()}`;
        const target = buckets.find((b) => b.key === key);
        if (!target) return;

        const kat = (t.kategori || '').toLowerCase();
        const amt = Number(t.jumlah) || 0;
        const fee = Number(t.fee_transfer) || 0;
        if (kat.includes('pemasukan')) {
          target.masuk += amt;
        } else if (kat.includes('pengeluaran')) {
          target.keluar += amt + fee;
        }
      });
    } else {
      for (let i = 6; i >= 0; i -= 1) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = d.toISOString().split('T')[0];
        const label = d.toLocaleDateString('id-ID', { weekday: 'short' });
        buckets.push({ key, label, masuk: 0, keluar: 0 });
      }

      transactions.forEach((t) => {
        const key = (t.tanggal || '').slice(0, 10);
        const target = buckets.find((b) => b.key === key);
        if (!target) return;

        const kat = (t.kategori || '').toLowerCase();
        const amt = Number(t.jumlah) || 0;
        const fee = Number(t.fee_transfer) || 0;
        if (kat.includes('pemasukan')) {
          target.masuk += amt;
        } else if (kat.includes('pengeluaran')) {
          target.keluar += amt + fee;
        }
      });
    }

    const maxVal = Math.max(
      1,
      ...buckets.map((b) => Math.max(b.masuk, b.keluar))
    );
    return { buckets, maxVal };
  }, [transactions, rangeMode]);

  // Proporsi Dompet Nyata: Likuid vs Aset vs Hutang/Piutang
  const composition = useMemo(() => {
    let liquid = 0;
    let asset = 0;
    let debt = 0;

    wallets.forEach((w) => {
      const name = (w.name || '').toLowerCase();
      const bal = Math.max(0, Number(w.balance) || 0);
      if (name.includes('aset') || name.includes('gudang')) {
        asset += bal;
      } else if (name.includes('hutang') || name.includes('piutang')) {
        debt += bal;
      } else {
        liquid += bal;
      }
    });

    const total = Math.max(1, liquid + asset + debt);
    return {
      liquid,
      asset,
      debt,
      liquidPct: Math.round((liquid / total) * 100),
      assetPct: Math.round((asset / total) * 100),
      debtPct: Math.round((debt / total) * 100),
    };
  }, [wallets]);

  const activeBucket =
    selectedIdx !== null
      ? chartSeries.buckets[selectedIdx]
      : chartSeries.buckets[chartSeries.buckets.length - 1];

  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl space-y-5">
      {/* Header + Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 size={18} className="text-cyan-400" />
          <h3 className="font-display text-sm sm:text-base font-bold text-slate-50">
            Grafik Arus Kas Nyata
          </h3>
        </div>

        <div className="flex rounded-xl border border-slate-700 bg-slate-950/80 p-0.5">
          <IconHint title="Rentang 6 Bulan" description="Lihat arus kas per bulan selama 6 bulan terakhir" align="right">
            <button
              type="button"
              onClick={() => {
                setRangeMode('monthly');
                setSelectedIdx(null);
              }}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                rangeMode === 'monthly'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              6 Bulan
            </button>
          </IconHint>
          <IconHint title="Rentang 7 Hari" description="Lihat arus kas harian 7 hari terakhir" align="right">
            <button
              type="button"
              onClick={() => {
                setRangeMode('daily');
                setSelectedIdx(null);
              }}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                rangeMode === 'daily'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              7 Hari
            </button>
          </IconHint>
        </div>
      </div>

      {/* Selected Bar Telemetry Readout */}
      {activeBucket && (
        <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-800 bg-slate-950/75 p-3">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
              <TrendingUp size={12} className="text-emerald-400" />
              Masuk ({activeBucket.label})
            </span>
            <div className="font-mono mt-0.5 text-sm font-bold text-emerald-400">
              {showBalances ? formatFullRp(activeBucket.masuk) : 'Rp ********'}
            </div>
          </div>
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
              <TrendingDown size={12} className="text-rose-400" />
              Keluar ({activeBucket.label})
            </span>
            <div className="font-mono mt-0.5 text-sm font-bold text-rose-400">
              {showBalances ? formatFullRp(activeBucket.keluar) : 'Rp ********'}
            </div>
          </div>
        </div>
      )}

      {/* Animated Data-Driven Bar Chart */}
      <div className="flex items-end justify-between gap-2 h-36 pt-2 px-1">
        {chartSeries.buckets.map((bucket, idx) => {
          const masukPct = Math.max(4, Math.round((bucket.masuk / chartSeries.maxVal) * 100));
          const keluarPct = Math.max(4, Math.round((bucket.keluar / chartSeries.maxVal) * 100));
          const isSelected =
            selectedIdx === idx ||
            (selectedIdx === null && idx === chartSeries.buckets.length - 1);

          return (
            <button
              key={bucket.key}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              onMouseEnter={() => setSelectedIdx(idx)}
              className={`group flex flex-1 flex-col items-center gap-1.5 rounded-xl py-1 transition-colors ${
                isSelected ? 'bg-slate-800/70' : 'hover:bg-slate-800/40'
              }`}
              title={`${bucket.label}: Masuk ${formatShortRp(bucket.masuk)} | Keluar ${formatShortRp(bucket.keluar)}`}
            >
              <div className="flex h-24 w-full items-end justify-center gap-1 px-1">
                <div
                  className="w-2.5 sm:w-3 rounded-t-md bg-emerald-500/85 transition-all duration-700"
                  style={{ height: `${bucket.masuk > 0 ? masukPct : 4}%` }}
                />
                <div
                  className="w-2.5 sm:w-3 rounded-t-md bg-rose-500/85 transition-all duration-700"
                  style={{ height: `${bucket.keluar > 0 ? keluarPct : 4}%` }}
                />
              </div>
              <span
                className={`font-mono text-[10px] font-bold ${
                  isSelected ? 'text-cyan-400' : 'text-slate-400'
                }`}
              >
                {bucket.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Animated Wealth Composition Bar */}
      <div className="border-t border-slate-800 pt-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-300">Komposisi Dompet Nyata</span>
          <span className="font-mono text-[11px] text-slate-400">
            Likuid {composition.liquidPct}% • Aset {composition.assetPct}%
          </span>
        </div>

        <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-950 border border-slate-800">
          <div
            className="bg-emerald-500 transition-all duration-700"
            style={{ width: `${composition.liquidPct}%` }}
            title={`Likuid: ${formatFullRp(composition.liquid)}`}
          />
          <div
            className="bg-cyan-500 transition-all duration-700"
            style={{ width: `${composition.assetPct}%` }}
            title={`Aset: ${formatFullRp(composition.asset)}`}
          />
          {composition.debtPct > 0 && (
            <div
              className="bg-amber-500 transition-all duration-700"
              style={{ width: `${composition.debtPct}%` }}
              title={`Hutang/Piutang: ${formatFullRp(composition.debt)}`}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Likuid ({showBalances ? formatShortRp(composition.liquid) : '****'})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-cyan-500" />
            Aset ({showBalances ? formatShortRp(composition.asset) : '****'})
          </span>
          {composition.debt > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Hutang/Piutang ({showBalances ? formatShortRp(composition.debt) : '****'})
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default FinanceCashflowChart;
