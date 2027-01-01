import React from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Store, User, X } from 'lucide-react';
import SubcategoryIcon from '../assets/SubcategoryIcon';
import { formatIDR } from './formatters';

/**
 * Komponen ikon ring mini untuk Total Pengeluaran Pribadi / Toko di header bulan & hari
 */
export const GroupRingIcon = ({ type = 'personal', percent = 0, size = 28 }) => {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const strokeWidth = 2.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const ringColor =
    clamped >= 100
      ? '#F43F5E'
      : clamped >= 75
      ? '#F59E0B'
      : type === 'toko'
      ? '#38BDF8'
      : '#10B981';

  const isOverLimit = Number(percent) >= 100;
  const IconComp = type === 'toko' ? Store : User;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${
        isOverLimit ? 'animate-pulse drop-shadow-[0_0_6px_rgba(244,63,94,0.75)]' : ''
      }`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148, 163, 184, 0.2)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500"
        />
      </svg>
      <IconComp
        size={Math.round(size * 0.44)}
        className={`absolute ${
          clamped >= 100
            ? 'text-rose-400'
            : type === 'toko'
            ? 'text-amber-300'
            : 'text-emerald-300'
        }`}
      />
    </div>
  );
};

/**
 * Modal Rincian Status Pengeluaran (Pribadi atau Operasional Toko) per Bulan / Hari
 */
const BudgetStatusModal = ({ isOpen, onClose, payload }) => {
  if (!isOpen || !payload || typeof document === 'undefined') return null;

  const { title, subtitle, groupType, totalSpent, totalLimit, items = [] } = payload;
  const totalPct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
  const overItems = items.filter((i) => i.spent > i.limit && i.limit > 0);
  const safeItems = items.filter((i) => !(i.spent > i.limit && i.limit > 0));

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl max-h-[88vh] overflow-y-auto relative"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
          aria-label="Tutup"
        >
          <X size={15} />
        </button>

        <div className="flex items-center gap-2.5">
          <GroupRingIcon type={groupType} percent={totalPct} size={36} />
          <div>
            <h3 className="font-display text-base font-bold text-slate-50">{title}</h3>
            <p className="text-xs text-slate-400">{subtitle}</p>
          </div>
        </div>

        {/* Ringkasan Total */}
        <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/80 p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Total Terpakai</span>
            <span
              className={`font-mono font-bold ${
                totalPct >= 100 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {totalPct}%
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-mono text-lg font-bold text-slate-50">
              {formatIDR(totalSpent)}
            </span>
            <span className="font-mono text-xs text-slate-400">
              dari batas {formatIDR(totalLimit)}
            </span>
          </div>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                totalPct >= 100
                  ? 'bg-rose-500'
                  : totalPct >= 75
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.min(100, totalPct)}%` }}
            />
          </div>
        </div>

        {/* Sudah Melewati Batas */}
        {overItems.length > 0 && (
          <div className="mt-4 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-400">
              <AlertTriangle size={13} />
              <span>Sudah Melewati Batas ({overItems.length})</span>
            </div>
            {overItems.map((it) => (
              <div
                key={it.name}
                className="flex items-center justify-between gap-2.5 rounded-xl border border-rose-500/30 bg-rose-950/20 px-3 py-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <SubcategoryIcon name={it.name} percent={it.pct} size={30} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100 truncate">{it.name}</div>
                    <div className="font-mono text-[10px] text-rose-300">
                      Lebih {formatIDR(it.spent - it.limit)} ({it.pct}%)
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono shrink-0">
                  <div className="text-xs font-bold text-rose-400">{formatIDR(it.spent)}</div>
                  <div className="text-[10px] text-slate-400">/ {formatIDR(it.limit)}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Masih Dalam Batas / Belum Terpakai */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            <CheckCircle2 size={13} />
            <span>Dalam Batas / Belum Terpakai ({safeItems.length})</span>
          </div>
          {safeItems.map((it) => (
            <div
              key={it.name}
              className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <SubcategoryIcon name={it.name} percent={it.pct} size={30} />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-100 truncate">{it.name}</div>
                  <div className="font-mono text-[10px] text-slate-400">
                    {it.spent > 0 ? `${it.pct}% terpakai` : 'Belum ada pengeluaran'}
                  </div>
                </div>
              </div>
              <div className="text-right font-mono shrink-0">
                <div className="text-xs font-bold text-slate-200">{formatIDR(it.spent)}</div>
                <div className="text-[10px] text-slate-400">/ {formatIDR(it.limit)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default BudgetStatusModal;
