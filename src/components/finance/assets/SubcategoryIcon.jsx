import React from 'react';
import {
  ArrowLeftRight,
  Zap,
  Briefcase,
  Car,
  Cookie,
  Cpu,
  Gamepad2,
  Gift,
  Heart,
  HeartPulse,
  Laptop,
  Megaphone,
  Package,
  Receipt,
  RefreshCw,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Users,
  Utensils,
  Wifi,
  Wrench,
} from 'lucide-react';

const SUBCATEGORY_ICON_MAP = {
  // Pribadi - Pengeluaran (Baru + Legacy)
  'makanan pokok': { Icon: Utensils, color: 'text-emerald-400' },
  'bahan dapur & sembako': { Icon: Package, color: 'text-orange-400' },
  'cemilan & minuman': { Icon: Cookie, color: 'text-amber-400' },
  cemilan: { Icon: Cookie, color: 'text-amber-400' },
  'transport & bensin': { Icon: Car, color: 'text-sky-400' },
  'pulsa, kuota & internet': { Icon: Wifi, color: 'text-violet-400' },
  'tagihan & utilitas': { Icon: Receipt, color: 'text-rose-400' },
  tagihan: { Icon: Receipt, color: 'text-rose-400' },
  'kesehatan & perawatan': { Icon: HeartPulse, color: 'text-pink-400' },
  'tanggungan & keluarga': { Icon: Users, color: 'text-orange-400' },
  'tanggungan bulanan & cicilan': { Icon: Receipt, color: 'text-rose-400' },
  tanggungan: { Icon: Users, color: 'text-orange-400' },
  'sedekah & sosial': { Icon: Heart, color: 'text-emerald-400' },
  'kebutuhan sekunder': { Icon: ShoppingBag, color: 'text-indigo-400' },
  'hiburan & hobi': { Icon: Gamepad2, color: 'text-purple-400' },

  // Pribadi - Pemasukan (Baru + Legacy)
  'gaji guru': { Icon: Briefcase, color: 'text-teal-400' },
  'bonus / freelance': { Icon: Sparkles, color: 'text-emerald-400' },
  'hibah / hadiah': { Icon: Gift, color: 'text-amber-400' },
  hibah: { Icon: Gift, color: 'text-amber-400' },
  'refund / cashback': { Icon: RefreshCw, color: 'text-sky-400' },

  // Toko
  'ongkir & packing': { Icon: Package, color: 'text-orange-400' },
  'listrik, air & internet lab': { Icon: Zap, color: 'text-yellow-400' },
  'bahan servis & konsumabel': { Icon: Wrench, color: 'text-cyan-400' },
  'marketing & iklan': { Icon: Megaphone, color: 'text-pink-400' },
  'operasional lainnya': { Icon: SlidersHorizontal, color: 'text-slate-300' },
  'pengeluaran operasional': { Icon: SlidersHorizontal, color: 'text-rose-400' },
  'stok laptop dagangan': { Icon: Laptop, color: 'text-blue-400' },
  'sparepart & komponen': { Icon: Cpu, color: 'text-cyan-400' },
  'alat kerja & tools': { Icon: Wrench, color: 'text-amber-400' },
  'pembelian aset': { Icon: Package, color: 'text-cyan-400' },
  'servis hardware / software': { Icon: Wrench, color: 'text-cyan-400' },
  'upgrade ram / ssd': { Icon: Cpu, color: 'text-emerald-400' },
  'install ulang & optimasi': { Icon: Zap, color: 'text-indigo-400' },
  'jasa project / konsultasi': { Icon: Sparkles, color: 'text-purple-400' },
  'penjualan laptop': { Icon: Laptop, color: 'text-emerald-400' },
  'penjualan sparepart / aksesoris': { Icon: Package, color: 'text-sky-400' },
  'penjualan project': { Icon: Sparkles, color: 'text-emerald-400' },

  // Transfer
  'fee transfer': { Icon: ArrowLeftRight, color: 'text-rose-400' },
};

const SubcategoryIcon = ({ name = '', percent = 0, size = 38 }) => {
  const key = name.trim().toLowerCase();
  const entry = SUBCATEGORY_ICON_MAP[key] || {
    Icon: ShoppingBag,
    color: 'text-slate-300',
  };
  const IconComponent = entry.Icon;

  const rawPct = Number(percent) || 0;
  const isOverLimit = rawPct >= 100;
  const clampedPct = Math.max(0, Math.min(100, rawPct));
  const strokeWidth = 3;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clampedPct / 100) * circumference;

  // Warna bar lingkaran dinamis: Emerald (<60%) -> Amber (60-84%) -> Merah (>=85%)
  const ringColor =
    clampedPct >= 85
      ? '#F43F5E'
      : clampedPct >= 60
      ? '#F59E0B'
      : '#10B981';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${
        isOverLimit ? 'animate-pulse drop-shadow-[0_0_6px_rgba(244,63,94,0.75)]' : ''
      }`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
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

      <IconComponent
        size={Math.round(size * 0.42)}
        className={`absolute ${clampedPct >= 85 ? 'text-rose-400' : entry.color}`}
      />
    </div>
  );
};

export default SubcategoryIcon;
