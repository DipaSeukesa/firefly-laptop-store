import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BatteryCharging,
  CheckCircle2,
  ChevronRight,
  Clock,
  Cpu,
  Gauge,
  HardDrive,
  Laptop,
  Layers,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Terminal,
  Wrench,
  Zap,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import Navbar from '../components/Navbar';
import { useTheme } from '../context/ThemeContext';

const QC_PROTOCOLS = {
  thermal: {
    label: 'Thermal & Stress',
    badge: 'TEMP < 78°C',
    summary:
      'Setiap unit dibongkar untuk pembersihan debu mikro, penggantian thermal paste performa tinggi, serta uji beban CPU/GPU selama 45 menit.',
    checks: [
      'Repaste thermal compound grade industri',
      'Pembersihan bilah kipas & heatsink tembaga',
      'Stress-test stabilitas clock tanpa thermal throttling',
    ],
  },
  storage: {
    label: 'NVMe & Memori',
    badge: 'HEALTH 95%+',
    summary:
      'Pemeriksaan kesehatan SSD NVMe melalui pembacaan S.M.A.R.T. dan pengujian integritas modul RAM dual-channel sebelum masuk etalase.',
    checks: [
      'Verifikasi S.M.A.R.T. wear-level & bad sector 0%',
      'Benchmark kecepatan baca/tulis NVMe real-world',
      'Opsi upgrade RAM & SSD langsung di meja lab',
    ],
  },
  battery: {
    label: 'Baterai & Port',
    badge: 'VERIFIED I/O',
    summary:
      'Laporan Battery Health transparan beserta pengecekan seluruh port USB-C, HDMI, webcam, mikrofon, keyboard, dan akurasi panel layar.',
    checks: [
      'Kalibrasi & laporan wear-level baterai jujur',
      'Tes pixel layar, backlight bleed & engsel presisi',
      'Uji seluruh port daya, Thunderbolt & Wi-Fi 6',
    ],
  },
};

const STATS = [
  {
    value: '24-Titik',
    label: 'Inspeksi Reality Lab',
    detail: 'Audit fisik, thermal, storage & baterai',
    accent: 'text-cyan-400',
  },
  {
    value: '500+',
    label: 'Unit Terkurasi',
    detail: 'Dipakai mahasiswa, kreator & teknisi',
    accent: 'text-emerald-400',
  },
  {
    value: '99.2%',
    label: 'Skor Kepuasan',
    detail: 'Transparansi kondisi tanpa ditutup-tutupi',
    accent: 'text-amber-400',
  },
  {
    value: '< 15 Mnt',
    label: 'Respon Konsultasi',
    detail: 'Langsung dijawab teknisi, bukan bot',
    accent: 'text-cyan-400',
  },
];

const TESTIMONIALS = [
  {
    name: 'Raka Pratama',
    role: 'Mahasiswa Teknik Informatika',
    unit: 'ThinkPad T14 Gen 2 • 16GB / 512GB',
    quote:
      'Pertama kali beli laptop second tapi rasanya seperti unit baru. Laporan battery health dan suhu stress-test dikasih lihat sebelum deal. Buat ngoding Docker & VS Code adem banget.',
    rating: 5,
    tag: 'Coding & Kuliah',
  },
  {
    name: 'Nadia Kusuma',
    role: 'UI/UX Designer & Freelance Editor',
    unit: 'Ultrabook 14" IPS 100% sRGB • Upgrade 1TB',
    quote:
      'Minta rekomendasi laptop buat Figma dan editing ringan sesuai budget 7 jutaan, langsung dibantu pilih plus upgrade NVMe 1TB di tempat. Packing aman dan layar mulus tanpa whitespot.',
    rating: 5,
    tag: 'Kreator Visual',
  },
  {
    name: 'Dimas Santoso',
    role: 'Network Engineer & IT Support',
    unit: 'Latitude 7420 • Dual-Channel RAM',
    quote:
      'Yang bikin tenang itu pengerjaan lab-nya rapi. Pas dibuka baut lengkap, heatsink bersih, pasta baru. Enak diajak diskusi teknis dan garansi servisnya jelas, bukan jual putus.',
    rating: 5,
    tag: 'Teknisi Lapangan',
  },
];

const WORKFLOW_STEPS = [
  {
    code: '01',
    title: 'Konsultasi Kebutuhan & Budget',
    desc: 'Ceritakan kebutuhan kuliah, desain, coding, atau kerja teknis Anda agar kami pilihkan arsitektur prosesor & layar paling efisien.',
  },
  {
    code: '02',
    title: 'Laporan Uji Lab Transparan',
    desc: 'Terima foto detail fisik asli, hasil cek S.M.A.R.T. SSD, battery health, dan opsi upgrade RAM/NVMe sesuai target performa.',
  },
  {
    code: '03',
    title: 'Siap Pakai & Bergaransi',
    desc: 'Unit dikirim dengan sistem bersih terkalibrasi dan perlindungan garansi teknisi Firefly Reality Lab.',
  },
];

const formatRupiahShort = (amount) => {
  if (!amount || Number.isNaN(Number(amount))) return null;
  const num = Number(amount);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
};

const Landing = () => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const [activeProtocol, setActiveProtocol] = useState('thermal');
  const [storeInfo, setStoreInfo] = useState({
    whatsapp: '',
    logo: '',
    shopName: 'Firefly Laptop Store',
    tagline: 'Kurasi Laptop Second Premium & Reality Lab',
  });
  const [catalogStats, setCatalogStats] = useState({
    readyCount: 0,
    minPrice: null,
  });

  useEffect(() => {
    let mounted = true;

    const loadStoreContext = async () => {
      try {
        const [{ data: settingsData }, { data: laptopsData }] = await Promise.all([
          supabase.from('settings').select('whatsapp, logo, shop_name, shop_tagline').limit(1).maybeSingle(),
          supabase.from('laptops').select('harga'),
        ]);

        if (!mounted) return;

        if (settingsData) {
          setStoreInfo({
            whatsapp: settingsData.whatsapp || '',
            logo: settingsData.logo || '',
            shopName: settingsData.shop_name || 'Firefly Laptop Store',
            tagline: settingsData.shop_tagline || 'Kurasi Laptop Second Premium & Reality Lab',
          });
        }

        if (Array.isArray(laptopsData) && laptopsData.length > 0) {
          const validPrices = laptopsData
            .map((item) => Number(item.harga))
            .filter((price) => !Number.isNaN(price) && price > 0);
          setCatalogStats({
            readyCount: laptopsData.length,
            minPrice: validPrices.length > 0 ? Math.min(...validPrices) : null,
          });
        }
      } catch (err) {
        console.error('Gagal memuat data toko untuk landing page:', err);
      }
    };

    loadStoreContext();
    return () => {
      mounted = false;
    };
  }, []);

  const buildWhatsAppUrl = (customMessage) => {
    const rawNumber = (storeInfo.whatsapp || '').replace(/[^0-9]/g, '');
    const text = encodeURIComponent(
      customMessage ||
        'Halo Firefly Laptop Store! Saya tertarik konsultasi rekomendasi laptop yang sudah lolos uji lab.'
    );
    if (!rawNumber) {
      return `https://wa.me/?text=${text}`;
    }
    const normalized = rawNumber.startsWith('0') ? `62${rawNumber.slice(1)}` : rawNumber;
    return `https://wa.me/${normalized}?text=${text}`;
  };

  const currentProtocol = QC_PROTOCOLS[activeProtocol];
  const minPriceLabel = formatRupiahShort(catalogStats.minPrice);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-200 overflow-x-hidden">
      {/* Subtle Architectural Background Grid & Ambient Glow */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148, 163, 184, 0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.25) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[520px] w-[860px] rounded-full bg-cyan-500/10 blur-[130px]" />
        <div className="absolute top-[38%] -right-40 h-[420px] w-[420px] rounded-full bg-emerald-500/10 blur-[120px]" />
        <div className="absolute bottom-16 -left-32 h-[360px] w-[360px] rounded-full bg-amber-500/5 blur-[120px]" />
      </div>

      {/* =========================================================
          1. UNIFIED NAVBAR (Sama dengan / dan /toko)
         ========================================================= */}
      <Navbar logo={storeInfo.logo} />

      <main className="relative z-10 pt-20">
        {/* =========================================================
            2. HERO SECTION — EDITORIAL PRECISION + HD 16:9 VISUAL
           ========================================================= */}
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pb-24 lg:pt-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Copy Column */}
            <div className="lg:col-span-6">
              {/* Live Status Badge */}
              <div className="mb-6 inline-flex flex-wrap items-center gap-2.5 rounded-full border border-slate-800 bg-slate-900/85 px-3.5 py-1.5 backdrop-blur-md">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </span>
                <span className="font-mono text-xs font-semibold text-emerald-400">
                  REALITY LAB QC VERIFIED
                </span>
                <span className="text-slate-600">•</span>
                <span className="text-xs font-medium text-slate-300">
                  {catalogStats.readyCount > 0
                    ? `${catalogStats.readyCount} unit siap kirim`
                    : 'Kurasi Mingguan Aktif'}
                </span>
              </div>

              <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-slate-50 sm:text-5xl lg:text-[3.5rem]">
                Laptop Second{' '}
                <span className="bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 bg-clip-text text-transparent">
                  Kelas Flagship.
                </span>
                <br />
                Lolos Uji Lab 24-Titik.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Kurasi laptop bisnis, workstation, dan ultrabook pilihan untuk{' '}
                <strong className="font-semibold text-slate-100">
                  mahasiswa, kreator, dan teknisi
                </strong>
                . Setiap unit melewati audit hardware menyeluruh, thermal repaste, serta laporan
                battery health transparan sebelum sampai ke meja kerja Anda.
              </p>

              {/* Primary & Secondary Actions */}
              <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
                <Link
                  to="/toko"
                  className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-2xl bg-cyan-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-xl shadow-cyan-500/20 transition-all hover:bg-cyan-400 sm:text-base"
                >
                  Jelajahi Katalog Unit
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href={buildWhatsAppUrl(
                    'Halo Firefly Reality Lab, saya ingin konsultasi rekomendasi laptop sesuai budget & kebutuhan kerja.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-2xl border border-slate-700 bg-slate-900/80 px-6 py-3.5 text-sm font-semibold text-slate-100 backdrop-blur-md transition-all hover:border-cyan-500/60 hover:bg-slate-900 sm:text-base"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-400" />
                  Tanya Teknisi via WA
                </a>
              </div>

              {/* Micro-Trust Checklist */}
              <div className="mt-8 grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-6 sm:grid-cols-3">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span className="text-xs font-medium text-slate-300">Garansi Teknisi Resmi</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <BatteryCharging className="h-4 w-4 shrink-0 text-cyan-400" />
                  <span className="text-xs font-medium text-slate-300">Cek Battery Health Jujur</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Zap className="h-4 w-4 shrink-0 text-amber-400" />
                  <span className="text-xs font-medium text-slate-300">Upgrade RAM/NVMe Cepat</span>
                </div>
              </div>
            </div>

            {/* Right Visual Column — HD Hero Banner 16:9 */}
            <div className="lg:col-span-6">
              <div className="relative rounded-3xl border border-slate-800 bg-slate-900/80 p-2.5 shadow-2xl shadow-cyan-950/50 backdrop-blur-xl">
                {/* Specular Top Hairline */}
                <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />

                <div className="relative overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-950">
                  <img
                    src={isLight ? '/images/hero-banner-light.png' : '/images/hero-banner.png'}
                    alt="Firefly Laptop Store — Laptop flagship kurasi Reality Lab di meja kerja presisi"
                    className="aspect-video w-full object-cover"
                    loading="eager"
                  />

                  {/* Subtle bottom vignette for readable telemetry overlay */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent" />

                  {/* Top-Left Compact Lab Tag */}
                  <div className="absolute left-3.5 top-3.5 inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-1.5 backdrop-blur-md">
                    <Terminal className="h-3.5 w-3.5 text-cyan-400" />
                    <span className="font-mono text-xs font-bold text-slate-100">
                      LAB-VERIFIED HARDWARE
                    </span>
                  </div>

                  {/* Bottom Telemetry Strip */}
                  <div className="absolute inset-x-3.5 bottom-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-slate-950/85 px-3 py-1.5 backdrop-blur-md">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      <span className="font-mono text-xs font-bold text-emerald-300">
                        24/24 QC PASSED
                      </span>
                    </div>

                    {minPriceLabel ? (
                      <div className="rounded-xl border border-slate-700/80 bg-slate-950/85 px-3 py-1.5 backdrop-blur-md">
                        <span className="text-xs text-slate-400">Mulai dari </span>
                        <span className="font-mono text-xs font-bold text-cyan-300">
                          {minPriceLabel}
                        </span>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-slate-700/80 bg-slate-950/85 px-3 py-1.5 backdrop-blur-md">
                        <span className="font-mono text-xs font-bold text-amber-300">
                          READY TO WORK
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Hardware Telemetry Mini Bar beneath Hero Image */}
                <div className="mt-3 grid grid-cols-3 gap-2 px-1 pb-1">
                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/70 px-3 py-2.5">
                    <span className="block text-xs text-slate-400">Thermal Audit</span>
                    <span className="font-mono mt-0.5 block text-sm font-bold text-cyan-400">
                      Repaste OK
                    </span>
                  </div>
                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/70 px-3 py-2.5">
                    <span className="block text-xs text-slate-400">SSD Health</span>
                    <span className="font-mono mt-0.5 block text-sm font-bold text-emerald-400">
                      95% – 100%
                    </span>
                  </div>
                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/70 px-3 py-2.5">
                    <span className="block text-xs text-slate-400">Dukungan</span>
                    <span className="font-mono mt-0.5 block text-sm font-bold text-amber-400">
                      Lab Support
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            3. BENTO GRID FEATURES & SERVICES SECTION (with feature-1 & feature-2)
           ========================================================= */}
        <section
          id="layanan"
          className="mx-auto max-w-7xl border-t border-slate-800/70 px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
        >
          {/* Section Header */}
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-lg border border-cyan-500/25 bg-cyan-500/10 px-3 py-1">
                <Layers className="h-3.5 w-3.5 text-cyan-400" />
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-300">
                  Firefly Reality Lab Standard
                </span>
              </div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
                Bukan Sekadar Jual Laptop Second.{' '}
                <span className="text-slate-400">Setiap Unit Diaudit Layaknya Lab.</span>
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              Kami menggabungkan inspeksi perangkat keras terbuka, kurasi seri bisnis tahan banting,
              dan layanan upgrade transparan dalam satu ekosistem.
            </p>
          </div>

          {/* Bento Grid Layout */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            {/* BENTO CARD 1 — Large Visual (feature-1.png) + Interactive Lab QC Switcher */}
            <article className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl transition-colors hover:border-cyan-500/40 sm:p-6 md:col-span-7">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs font-bold text-cyan-300">
                    <Cpu className="h-3.5 w-3.5" />
                    DIAGNOSTIK 24-TITIK
                  </span>
                  <span className="font-mono text-xs font-bold text-emerald-400">
                    {currentProtocol.badge}
                  </span>
                </div>

                <h3 className="font-display mt-4 text-xl font-bold text-slate-50 sm:text-2xl">
                  Inspeksi Internal Terbuka & Thermal Repaste
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {currentProtocol.summary}
                </p>

                {/* Interactive Protocol Tabs (Touch-friendly) */}
                <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Detail uji lab">
                  {Object.entries(QC_PROTOCOLS).map(([key, item]) => {
                    const isActive = activeProtocol === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveProtocol(key)}
                        className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                          isActive
                            ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                            : 'border border-slate-700 bg-slate-950/70 text-slate-300 hover:border-slate-600 hover:text-slate-100'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {/* Checklist for Active Tab */}
                <ul className="mt-4 space-y-2">
                  {currentProtocol.checks.map((check) => (
                    <li key={check} className="flex items-start gap-2.5 text-xs text-slate-300 sm:text-sm">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{check}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Feature 1 HD Visual (4:3) */}
              <div className="mt-6 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
                <img
                  src={isLight ? '/images/feature-1-light.png' : '/images/feature-1.png'}
                  alt="Meja diagnostik hardware Firefly Reality Lab dengan laptop terbuka, heatpipe tembaga, dan obeng presisi"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  loading="lazy"
                />
              </div>
            </article>

            {/* BENTO CARD 2 — Large Visual (feature-2.png) */}
            <article className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl transition-colors hover:border-emerald-500/40 sm:p-6 md:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-xs font-bold text-emerald-300">
                    <Award className="h-3.5 w-3.5" />
                    KURASI SIAP PAKAI
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-400">GRADE A+</span>
                </div>

                <h3 className="font-display mt-4 text-xl font-bold text-slate-50 sm:text-2xl">
                  Dipilih Khusus untuk Produktivitas Serius
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Fokus pada lini bisnis & kreator yang terkenal tangguh—keyboard nyaman, sasis kokoh,
                  layar akurat, dan mudah di-upgrade untuk jangka panjang.
                </p>

                {/* Audience Chips */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {['Mahasiswa & Riset', 'Desain & Editing', 'Coding & DevOps', 'Teknisi Mobile'].map(
                    (badge) => (
                      <span
                        key={badge}
                        className="rounded-lg border border-slate-700/80 bg-slate-950/75 px-2.5 py-1 text-xs font-medium text-slate-300"
                      >
                        {badge}
                      </span>
                    )
                  )}
                </div>
              </div>

              {/* Feature 2 HD Visual (4:3) */}
              <div className="mt-6 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
                <img
                  src={isLight ? '/images/feature-2-light.png' : '/images/feature-2.png'}
                  alt="Setup meja kerja minimalis modern dengan ultrabook aluminium, keyboard mekanikal, dan NVMe eksternal"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  loading="lazy"
                />
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4">
                <span className="text-xs font-medium text-slate-400">
                  Butuh rekomendasi sesuai jurusan/kerja?
                </span>
                <Link
                  to="/toko"
                  className="inline-flex items-center gap-1 text-xs font-bold text-cyan-400 hover:text-cyan-300"
                >
                  Lihat Unit
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </article>

            {/* BENTO CARD 3 — Transparency */}
            <article className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 backdrop-blur-xl transition-colors hover:border-slate-700 md:col-span-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
                <Gauge className="h-5 w-5" />
              </div>
              <h3 className="font-display mt-4 text-lg font-bold text-slate-50">
                Transparansi Fisik & Baterai
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Foto asli unit yang akan Anda terima, lengkap dengan persentase kesehatan baterai dan
                catatan minus mikro jika ada. Nol kejutan saat paket dibuka.
              </p>
            </article>

            {/* BENTO CARD 4 — Custom Upgrade */}
            <article className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 backdrop-blur-xl transition-colors hover:border-slate-700 md:col-span-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                <HardDrive className="h-5 w-5" />
              </div>
              <h3 className="font-display mt-4 text-lg font-bold text-slate-50">
                Upgrade RAM & NVMe Presisi
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Butuh 16GB/32GB RAM atau SSD NVMe 1TB untuk virtual machine & proyek video? Tim lab
                kami pasang dan uji kompatibilitasnya sebelum dikirim.
              </p>
            </article>

            {/* BENTO CARD 5 — After-Sales */}
            <article className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 backdrop-blur-xl transition-colors hover:border-slate-700 md:col-span-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
                <Wrench className="h-5 w-5" />
              </div>
              <h3 className="font-display mt-4 text-lg font-bold text-slate-50">
                Garansi & Dukungan Teknisi
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Ada kendala driver, suhu, atau klaim garansi? Anda terhubung langsung ke teknisi
                Reality Lab kami dengan respon cepat dan penanganan jelas.
              </p>
            </article>
          </div>
        </section>

        {/* =========================================================
            4. WORKFLOW / STANDAR QC SECTION
           ========================================================= */}
        <section
          id="alur"
          className="mx-auto max-w-7xl border-t border-slate-800/70 px-4 py-16 sm:px-6 lg:px-8"
        >
          <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 backdrop-blur-xl sm:p-8 lg:p-10">
            <div className="max-w-2xl">
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-400">
                PROSES TANPA RIBET
              </span>
              <h2 className="font-display mt-2 text-2xl font-bold text-slate-50 sm:text-3xl">
                3 Langkah Menuju Laptop yang Tepat
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {WORKFLOW_STEPS.map((step) => (
                <div
                  key={step.code}
                  className="relative rounded-2xl border border-slate-800 bg-slate-950/75 p-5"
                >
                  <span className="font-mono inline-flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-sm font-bold text-cyan-400">
                    {step.code}
                  </span>
                  <h3 className="font-display mt-4 text-base font-bold text-slate-100">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            5. TRUST METRICS & TESTIMONIALS SECTION
           ========================================================= */}
        <section
          id="testimoni"
          className="mx-auto max-w-7xl border-t border-slate-800/70 px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
        >
          {/* Stats Bento Bar */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {STATS.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl"
              >
                <div className={`font-mono text-2xl font-bold sm:text-3xl ${stat.accent}`}>
                  {stat.value}
                </div>
                <div className="font-display mt-1.5 text-sm font-bold text-slate-100">
                  {stat.label}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{stat.detail}</p>
              </div>
            ))}
          </div>

          {/* Testimonials Heading */}
          <div className="mt-14 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-emerald-400">
                DIPERCAYA PENGGUNA AKTIF
              </span>
              <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
                Apa Kata Pembeli Firefly
              </h2>
            </div>
            <p className="max-w-md text-sm text-slate-400">
              Ulasan nyata dari mahasiswa, kreator konten, hingga engineer yang mengandalkan unit
              kurasi Firefly setiap hari.
            </p>
          </div>

          {/* Testimonials Grid */}
          <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {TESTIMONIALS.map((item) => (
              <blockquote
                key={item.name}
                className="flex flex-col justify-between rounded-3xl border border-slate-800 bg-slate-900/80 p-6 backdrop-blur-xl"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1" aria-label={`${item.rating} dari 5 bintang`}>
                      {Array.from({ length: item.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="h-4 w-4 fill-amber-400 text-amber-400"
                        />
                      ))}
                    </div>
                    <span className="rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1 font-mono text-xs font-semibold text-cyan-300">
                      {item.tag}
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-slate-200">
                    “{item.quote}”
                  </p>
                </div>

                <footer className="mt-6 border-t border-slate-800/80 pt-4">
                  <div className="font-display text-sm font-bold text-slate-50">{item.name}</div>
                  <div className="text-xs text-slate-400">{item.role}</div>
                  <div className="font-mono mt-1.5 text-xs font-medium text-emerald-400">
                    {item.unit}
                  </div>
                </footer>
              </blockquote>
            ))}
          </div>

          {/* Final Conversion CTA Card */}
          <div className="relative mt-14 overflow-hidden rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/50 p-7 sm:p-10">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl" />
            <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <span className="font-mono inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300">
                  <Clock className="h-3.5 w-3.5" />
                  STOK KURASI TERBATAS SETIAP MINGGU
                </span>
                <h2 className="font-display mt-3 text-2xl font-bold text-slate-50 sm:text-3xl">
                  Siap Temukan Laptop Andalan Anda Berikutnya?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
                  Lihat daftar unit yang tersedia real-time di katalog kami, atau kirim budget dan
                  aplikasi yang Anda pakai agar teknisi kami bantu pilihkan yang paling pas.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
                <Link
                  to="/toko"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-cyan-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition-all hover:bg-cyan-400"
                >
                  Buka Katalog Lengkap
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href={buildWhatsAppUrl(
                    'Halo Firefly, saya mau tanya rekomendasi laptop second berkualitas untuk kebutuhan saya.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-950/80 px-6 py-3 text-sm font-semibold text-slate-100 transition-all hover:border-cyan-400"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-400" />
                  Chat WhatsApp
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* =========================================================
          6. MINIMALIST & RESPONSIVE FOOTER
         ========================================================= */}
      <footer className="relative z-10 border-t border-slate-800/80 bg-slate-950/90">
        <div className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 sm:pb-12 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/30 bg-slate-900">
                  <Sparkles className="h-4 w-4 text-amber-400" />
                </div>
                <div>
                  <span className="font-display block text-base font-bold text-slate-100">
                    {storeInfo.shopName}
                  </span>
                  <span className="font-mono block text-xs text-cyan-400">
                    Reality Lab & Curated Hardware
                  </span>
                </div>
              </div>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-slate-400 sm:text-sm">
                {storeInfo.tagline}. Standar inspeksi transparan untuk mahasiswa, kreator, dan
                profesional teknis.
              </p>
            </div>

            <div className="md:col-span-3">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300">
                Navigasi
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li>
                  <Link to="/toko" className="transition-colors hover:text-cyan-400">
                    Katalog Laptop
                  </Link>
                </li>
                <li>
                  <a href="#layanan" className="transition-colors hover:text-cyan-400">
                    Layanan & Uji Lab
                  </a>
                </li>
                <li>
                  <a href="#testimoni" className="transition-colors hover:text-cyan-400">
                    Testimoni Pembeli
                  </a>
                </li>
                <li>
                  <Link to="/admin/login" className="transition-colors hover:text-cyan-400">
                    Portal Admin Lab
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300">
                Kontak & Jam Lab
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
                <li className="flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0 text-cyan-400" />
                  <span>Senin – Sabtu, 09.00 – 21.00 WITA</span>
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Firefly Reality Lab • Pengiriman Seluruh Indonesia</span>
                </li>
                <li>
                  <a
                    href={buildWhatsAppUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 font-semibold text-cyan-400 hover:text-cyan-300"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Hubungi Teknisi via WhatsApp
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row">
            <p>© {new Date().getFullYear()} Firefly Laptop Store & Reality Lab. Seluruh hak cipta dilindungi.</p>
            <p className="font-mono text-xs text-slate-500">
              QC-24 VERIFIED • OBSIDIAN LAB EDITION
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
