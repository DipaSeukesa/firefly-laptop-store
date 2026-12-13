import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  FolderKanban,
  Laptop,
  Layers,
  Lock,
  MessageCircle,
  Package,
  Sparkles,
  Store,
  Terminal,
  TrendingDown,
  TrendingUp,
  Wallet,
  Wrench,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import Navbar from '../components/Navbar';
import { useTheme } from '../context/ThemeContext';

const MODULE_CATEGORIES = [
  { id: 'all', label: 'Semua Modul' },
  { id: 'core', label: 'Fokus Utama' },
  { id: 'public', label: 'Publik & Etalase' },
];

const ECOSYSTEM_MODULES = [
  {
    id: 'assets',
    title: 'Reality Lab & Gudang Aset',
    subtitle: '6-Zone Matrix RK1–MJ3',
    route: '/assets',
    category: 'core',
    access: 'Fokus #1',
    accent: 'cyan',
    icon: Package,
    description:
      'Sumber kebenaran stok fisik: unit laptop dagangan (L1), sparepart/komponen (L2), dan alat kerja (L3) terintegrasi ke Saldo Aset Keuangan.',
  },
  {
    id: 'finance',
    title: 'Keuangan & Multi-Dompet',
    subtitle: 'Cashflow, Modal & Saldo Awal',
    route: '/finance',
    category: 'core',
    access: 'Fokus #1',
    accent: 'emerald',
    icon: Wallet,
    description:
      'Pembukuan arus kas jual-beli, servis klien, biaya project, penyesuaian saldo awal dompet, dan sinkronisasi nilai aset.',
  },
  {
    id: 'projects',
    title: 'Projects & Kebutuhan Alat',
    subtitle: 'Terintegrasi Aset & Kas',
    route: '/projects',
    category: 'core',
    access: 'Fokus #2',
    accent: 'amber',
    icon: FolderKanban,
    description:
      'Daftar project utama, servis klien, dan refurbish unit lengkap dengan pengecekan otomatis ketersediaan alat di Gudang Aset.',
  },
  {
    id: 'toko',
    title: 'Etalase & Lapak Laptop',
    subtitle: 'Public Storefront',
    route: '/toko',
    alias: '/lapak',
    category: 'public',
    access: 'Publik',
    accent: 'cyan',
    icon: Store,
    description:
      'Katalog laptop bekas berkualitas dengan filter ikon interaktif, galeri foto, dan checkout langsung via WhatsApp.',
  },
  {
    id: 'landing',
    title: 'Profil & Standar Uji Lab',
    subtitle: 'Brand Showcase',
    route: '/landing',
    category: 'public',
    access: 'Publik',
    accent: 'emerald',
    icon: Sparkles,
    description:
      'Halaman profil Firefly Reality Lab untuk menjelaskan inspeksi 24-titik dan testimoni pembeli.',
  },
  {
    id: 'admin',
    title: 'Admin Suite & Stok Etalase',
    subtitle: 'Catalog & Store Config',
    route: '/admin/dashboard',
    category: 'core',
    access: 'Workspace',
    accent: 'rose',
    icon: Wrench,
    description:
      'Kelola unit laptop yang tampil di etalase /toko, foto produk, serta pengaturan nomor WhatsApp.',
  },
];

const ACCENT_MAP = {
  cyan: {
    border: 'hover:border-cyan-500/50',
    iconWrap: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400',
    badge: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10',
    link: 'text-cyan-400 group-hover:text-cyan-300',
  },
  emerald: {
    border: 'hover:border-emerald-500/50',
    iconWrap: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
    badge: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
    link: 'text-emerald-400 group-hover:text-emerald-300',
  },
  amber: {
    border: 'hover:border-amber-500/50',
    iconWrap: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
    badge: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
    link: 'text-amber-400 group-hover:text-amber-300',
  },
  rose: {
    border: 'hover:border-rose-500/50',
    iconWrap: 'border-rose-500/30 bg-rose-500/10 text-rose-400',
    badge: 'text-rose-300 border-rose-500/30 bg-rose-500/10',
    link: 'text-rose-400 group-hover:text-rose-300',
  },
};

const formatRupiah = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
};

const Home = () => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const [activeFilter, setActiveFilter] = useState('all');
  const [isAdmin, setIsAdmin] = useState(false);
  const [liveMetrics, setLiveMetrics] = useState({
    laptopCount: 0,
    whatsapp: '',
    shopName: 'Firefly Ecosystem',
    logo: '',
  });
  const [financeWidget, setFinanceWidget] = useState({
    totalKekayaan: 0,
    profitBulanIni: 0,
    keluarBulanIni: 0,
    saldoAsetWallet: 0,
  });
  const [assetWidget, setAssetWidget] = useState({
    totalModal: 0,
    totalItems: 0,
    totalQty: 0,
    potentialProfit: 0,
  });

  useEffect(() => {
    let mounted = true;

    const loadContext = async () => {
      try {
        const [{ data: sessionData }, { data: settingsData }, { count }] = await Promise.all([
          supabase.auth.getSession(),
          supabase.from('settings').select('whatsapp, shop_name, logo').limit(1).maybeSingle(),
          supabase.from('laptops').select('id', { count: 'exact', head: true }),
        ]);

        if (!mounted) return;
        const loggedIn = Boolean(sessionData?.session);
        setIsAdmin(loggedIn);
        setLiveMetrics({
          laptopCount: count || 0,
          whatsapp: settingsData?.whatsapp || '',
          shopName: settingsData?.shop_name || 'Firefly Ecosystem',
          logo: settingsData?.logo || '',
        });

        if (loggedIn) {
          const [{ data: walletsData }, { data: financesData }, { data: assetsData }] =
            await Promise.all([
              supabase.from('wallets').select('name, balance'),
              supabase.from('finances').select('tanggal, tipe_transaksi, kategori, jumlah, harga_beli, fee_transfer'),
              supabase.from('assets').select('kategori_layer, harga_modal, harga_jual_target, qty'),
            ]);

          if (!mounted) return;

          const walletsList = walletsData || [];
          const financesList = financesData || [];
          const assetsList = assetsData || [];

          const now = new Date();
          const m = now.getMonth();
          const y = now.getFullYear();
          const monthly = financesList.filter((t) => {
            const d = new Date(t.tanggal);
            return d.getMonth() === m && d.getFullYear() === y;
          });

          const totalKekayaan = walletsList.reduce((acc, w) => acc + (Number(w.balance) || 0), 0);
          const asetWallet = walletsList.find((w) => (w.name || '').toLowerCase().includes('aset'));
          const pt = monthly
            .filter((t) => t.kategori === 'pemasukan penjualan' || t.kategori === 'pemasukan jasa')
            .reduce((acc, t) => acc + ((Number(t.jumlah) || 0) - (Number(t.harga_beli) || 0)), 0);
          const pl = monthly
            .filter((t) => t.tipe_transaksi === 'pribadi' && (t.kategori || '').toLowerCase().includes('pemasukan'))
            .reduce((acc, t) => acc + (Number(t.jumlah) || 0), 0);
          const kt = monthly
            .filter((t) => (t.kategori || '').toLowerCase().includes('pengeluaran'))
            .reduce((acc, t) => acc + (Number(t.jumlah) || 0) + (Number(t.fee_transfer) || 0), 0);

          setFinanceWidget({
            totalKekayaan,
            profitBulanIni: pt + pl,
            keluarBulanIni: kt,
            saldoAsetWallet: Number(asetWallet?.balance) || 0,
          });

          const totalModal = assetsList.reduce(
            (acc, a) => acc + (Number(a.harga_modal) || 0) * (Number(a.qty) || 1),
            0
          );
          const totalQty = assetsList.reduce((acc, a) => acc + (Number(a.qty) || 1), 0);
          const potentialProfit = assetsList
            .filter((a) => a.kategori_layer === 1)
            .reduce((acc, a) => {
              const margin = (Number(a.harga_jual_target) || 0) - (Number(a.harga_modal) || 0);
              return acc + (margin > 0 ? margin * (Number(a.qty) || 1) : 0);
            }, 0);

          setAssetWidget({
            totalModal,
            totalItems: assetsList.length,
            totalQty,
            potentialProfit,
          });
        }
      } catch (err) {
        console.error('Error memuat ringkasan hub:', err);
      }
    };

    loadContext();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setIsAdmin(Boolean(session));
        if (session) loadContext();
      }
    });

    return () => {
      mounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const filteredModules = useMemo(() => {
    if (activeFilter === 'all') return ECOSYSTEM_MODULES;
    return ECOSYSTEM_MODULES.filter((mod) => mod.category === activeFilter);
  }, [activeFilter]);

  const buildWhatsAppUrl = () => {
    const raw = (liveMetrics.whatsapp || '').replace(/[^0-9]/g, '');
    const text = encodeURIComponent(
      'Halo Firefly! Saya ingin konsultasi atau menanyakan unit laptop di etalase.'
    );
    if (!raw) return `https://wa.me/?text=${text}`;
    const normalized = raw.startsWith('0') ? `62${raw.slice(1)}` : raw;
    return `https://wa.me/${normalized}?text=${text}`;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-200 overflow-x-hidden">
      {/* Ambient Animated Background & Subtle Firefly Particles */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148, 163, 184, 0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.25) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />
        <div className="absolute -top-32 left-1/3 h-[460px] w-[720px] rounded-full bg-cyan-500/10 blur-[130px]" />
        <div className="absolute bottom-0 right-1/4 h-[380px] w-[500px] rounded-full bg-emerald-500/10 blur-[130px]" />

        {[12, 28, 46, 67, 83].map((leftPct, idx) => (
          <span
            key={leftPct}
            className="firefly"
            style={{
              left: `${leftPct}%`,
              opacity: 0,
              animation: `firefly-fly ${16 + idx * 3}s infinite ease-in-out`,
              animationDelay: `${idx * 1.4}s`,
            }}
          />
        ))}
      </div>

      {/* Unified Navbar */}
      <Navbar logo={liveMetrics.logo} />

      <main className="relative z-10 pt-20">
        {/* =========================================================
            1. HERO COMMAND CENTER + ANIMATED ECOSYSTEM SVG
           ========================================================= */}
        <section className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6 sm:pt-12 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Intro & Quick Actions */}
            <div className="lg:col-span-6">
              <div className="mb-5 inline-flex flex-wrap items-center gap-2.5 rounded-full border border-slate-800 bg-slate-900/85 px-3.5 py-1.5 backdrop-blur-md">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyan-400" />
                </span>
                <span className="font-mono text-xs font-bold text-cyan-300">
                  FIREFLY COMMAND HUB
                </span>
                <span className="text-slate-600">•</span>
                <span className="text-xs font-medium text-slate-300">
                  {isAdmin ? 'Mode Workspace Aktif' : 'Mode Publik'}
                </span>
              </div>

              <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-slate-50 sm:text-5xl">
                Kendali{' '}
                <span className="bg-gradient-to-r from-cyan-400 via-emerald-300 to-amber-300 bg-clip-text text-transparent">
                  Aset, Keuangan & Project
                </span>{' '}
                dalam Satu Layar.
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300">
                Pusat panduan bisnis & eksekusi harian: kelola stok barang jualan dan alat kerja di{' '}
                <strong className="font-semibold text-slate-100">Gudang Aset</strong>, pantau arus
                kas di <strong className="font-semibold text-slate-100">Keuangan</strong>, cek
                kelengkapan alat per <strong className="font-semibold text-slate-100">Project</strong>,
                dan jual unit lewat{' '}
                <Link
                  to="/toko"
                  className="font-mono font-semibold text-cyan-400 underline decoration-cyan-500/40 underline-offset-4 hover:text-cyan-300"
                >
                  /toko
                </Link>
                .
              </p>

              {/* Primary Hub Actions */}
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  to="/projects"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-2xl bg-cyan-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-xl shadow-cyan-500/20 transition-all hover:bg-cyan-400"
                >
                  <FolderKanban className="h-4 w-4" />
                  Buka Projects
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/toko"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-2xl border border-slate-700 bg-slate-900/80 px-5 py-3 text-sm font-semibold text-slate-100 transition-all hover:border-emerald-500/60 hover:text-emerald-300"
                >
                  <Laptop className="h-4 w-4 text-emerald-400" />
                  Etalase (/toko)
                </Link>
              </div>
            </div>

            {/* Right Column: Animated Ecosystem SVG Showcase */}
            <div className="lg:col-span-6">
              <div className="relative rounded-3xl border border-slate-800 bg-slate-900/80 p-3 shadow-2xl shadow-cyan-950/40 backdrop-blur-xl">
                <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent" />

                <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
                  <img
                    src={isLight ? '/images/hub-ecosystem-light.svg' : '/images/hub-ecosystem.svg'}
                    alt="Diagram animasi ekosistem Firefly OS"
                    className="w-full h-auto block"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/90 bg-slate-950/90 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <Terminal className="h-3.5 w-3.5 text-cyan-400" />
                      <span className="font-mono text-xs font-bold text-slate-200">
                        ECOSYSTEM TOPOLOGY
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-emerald-400">
                      {liveMetrics.laptopCount} UNIT DI TOKO
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            2. READ-ONLY DASHBOARD WIDGETS: LAPORAN KEUANGAN & TOTAL ASET
           ========================================================= */}
        <section
          aria-label="Ringkasan Keuangan dan Total Aset"
          className="mx-auto max-w-7xl border-t border-slate-800/70 px-4 py-10 sm:px-6 lg:px-8"
        >
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* WIDGET 1: LAPORAN KEUANGAN (TAMPILAN SAJA) */}
            <div className="flex flex-col justify-between rounded-3xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl sm:p-6">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                      <Wallet className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-50">
                        Laporan Keuangan
                      </h2>
                      <p className="font-mono text-xs text-slate-400">Ringkasan Kas & Profit</p>
                    </div>
                  </div>
                  <Link
                    to="/finance"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-1.5 text-xs font-bold text-emerald-400 hover:border-emerald-500/50"
                  >
                    Buka
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {isAdmin ? (
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
                      <span className="text-xs text-slate-400">Total Kekayaan (Dompet)</span>
                      <div className="font-mono mt-1 text-lg font-bold text-emerald-400 sm:text-xl">
                        {formatRupiah(financeWidget.totalKekayaan)}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
                      <span className="text-xs text-slate-400">Saldo Dompet Aset</span>
                      <div className="font-mono mt-1 text-lg font-bold text-cyan-400 sm:text-xl">
                        {formatRupiah(financeWidget.saldoAsetWallet)}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                        Profit Bulan Ini
                      </span>
                      <div className="font-mono mt-1 text-base font-bold text-slate-100">
                        {formatRupiah(financeWidget.profitBulanIni)}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <TrendingDown className="h-3.5 w-3.5 text-rose-400" />
                        Keluar Bulan Ini
                      </span>
                      <div className="font-mono mt-1 text-base font-bold text-rose-400">
                        {formatRupiah(financeWidget.keluarBulanIni)}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
                    <div className="flex items-center gap-3">
                      <Lock className="h-5 w-5 text-slate-400" />
                      <span className="text-xs text-slate-300">
                        Masuk sebagai Admin untuk melihat ringkasan saldo & arus kas.
                      </span>
                    </div>
                    <Link
                      to="/admin/login"
                      className="shrink-0 rounded-xl bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                    >
                      Masuk
                    </Link>
                  </div>
                )}
              </div>

              <div className="mt-5 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
                <img
                  src={isLight ? '/images/hub-growth-flow-light.svg' : '/images/hub-growth-flow.svg'}
                  alt="Grafik telemetri arus kas Firefly"
                  className="w-full h-auto block"
                />
              </div>
            </div>

            {/* WIDGET 2: TOTAL ASET (TAMPILAN SAJA) */}
            <div className="flex flex-col justify-between rounded-3xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl sm:p-6">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
                      <Package className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-50">
                        Ringkasan Total Aset
                      </h2>
                      <p className="font-mono text-xs text-slate-400">Stok Fisik & Nilai Modal</p>
                    </div>
                  </div>
                  <Link
                    to="/assets"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-1.5 text-xs font-bold text-cyan-400 hover:border-cyan-500/50"
                  >
                    Buka
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {isAdmin ? (
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
                      <span className="text-xs text-slate-400">Total Nilai Modal Aset</span>
                      <div className="font-mono mt-1 text-lg font-bold text-cyan-400 sm:text-xl">
                        {formatRupiah(assetWidget.totalModal)}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
                      <span className="text-xs text-slate-400">Potensi Margin L1</span>
                      <div className="font-mono mt-1 text-lg font-bold text-emerald-400 sm:text-xl">
                        {formatRupiah(assetWidget.potentialProfit)}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
                      <span className="text-xs text-slate-400">Total Jenis & Unit</span>
                      <div className="font-mono mt-1 text-base font-bold text-slate-100">
                        {assetWidget.totalItems} Item ({assetWidget.totalQty} Qty)
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
                      <span className="text-xs text-slate-400">Unit Tampil di /toko</span>
                      <div className="font-mono mt-1 text-base font-bold text-amber-400">
                        {liveMetrics.laptopCount} Unit Siap Jual
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
                    <div className="flex items-center gap-3">
                      <Layers className="h-5 w-5 text-cyan-400" />
                      <span className="text-xs text-slate-300">
                        Etalase publik saat ini menampilkan {liveMetrics.laptopCount} unit siap jual.
                      </span>
                    </div>
                    <Link
                      to="/toko"
                      className="shrink-0 rounded-xl bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                    >
                      Lihat Toko
                    </Link>
                  </div>
                )}
              </div>

              <div className="mt-5 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
                <img
                  src={isLight ? '/images/hub-reality-lab-light.svg' : '/images/hub-reality-lab.svg'}
                  alt="Matriks 6 zona Reality Lab"
                  className="w-full h-auto block"
                />
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            3. STREAMLINED MODULES DIRECTORY (6 CORE MODULES)
           ========================================================= */}
        <section
          id="modul"
          className="mx-auto max-w-7xl border-t border-slate-800/70 px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
        >
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-400">
                MODUL INTI TERPILIH
              </span>
              <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-slate-50">
                Akses Cepat Workspace & Toko
              </h2>
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter kategori modul">
              {MODULE_CATEGORIES.map((cat) => {
                const isActive = activeFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFilter(cat.id)}
                    className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20'
                        : 'border border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700 hover:text-slate-100'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredModules.map((mod) => {
              const IconComponent = mod.icon;
              const style = ACCENT_MAP[mod.accent];
              return (
                <Link
                  key={mod.id}
                  to={mod.route}
                  className={`group flex flex-col justify-between rounded-3xl border border-slate-800 bg-slate-900/80 p-6 backdrop-blur-xl transition-all hover:-translate-y-1 ${style.border}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${style.iconWrap}`}
                      >
                        <IconComponent className="h-5 w-5" />
                      </div>
                      <span
                        className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-bold ${style.badge}`}
                      >
                        {mod.access}
                      </span>
                    </div>

                    <h3 className="font-display mt-5 text-lg font-bold text-slate-50">
                      {mod.title}
                    </h3>
                    <p className="font-mono mt-0.5 text-xs text-slate-400">
                      {mod.subtitle} • {mod.route}
                      {mod.alias ? ` (${mod.alias})` : ''}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-slate-300">
                      {mod.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-800/80 pt-4">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${style.link}`}>
                      Buka Modul
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-slate-500 transition-colors group-hover:text-slate-300" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-slate-800/80 bg-slate-950/90">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span className="font-display font-bold text-slate-200">{liveMetrics.shopName}</span>
            <span className="text-slate-600">•</span>
            <span>Firefly Command Hub</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link to="/toko" className="font-semibold text-cyan-400 hover:text-cyan-300">
              Toko (/toko)
            </Link>
            <Link to="/projects" className="hover:text-slate-200">
              Projects
            </Link>
            <Link to="/assets" className="hover:text-slate-200">
              Aset
            </Link>
            <Link to="/finance" className="hover:text-slate-200">
              Keuangan
            </Link>
            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-emerald-400 hover:text-emerald-300"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
