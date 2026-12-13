import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownNarrowWide,
  ArrowUpWideNarrow,
  BatteryCharging,
  Briefcase,
  Clock,
  Cpu,
  Eye,
  Feather,
  Gamepad2,
  HardDrive,
  Laptop,
  Layers,
  LayoutGrid,
  MessageCircle,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Wallet,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ProductDetailModal from '../components/ProductDetailModal';
import IconHint from '../components/IconHint';
import { supabase } from '../lib/supabase';
import { useTheme } from '../context/ThemeContext';

const getCategoryIcon = (categoryName) => {
  const normalized = (categoryName || '').toLowerCase();
  if (normalized.includes('gam')) return Gamepad2;
  if (normalized.includes('ultra') || normalized.includes('tipis') || normalized.includes('slim'))
    return Feather;
  if (normalized.includes('bisnis') || normalized.includes('office') || normalized.includes('think'))
    return Briefcase;
  if (normalized.includes('work') || normalized.includes('creat') || normalized.includes('desain'))
    return Cpu;
  if (normalized.includes('hemat') || normalized.includes('budget') || normalized.includes('pelajar'))
    return Wallet;
  return Tag;
};

const formatRupiah = (value) => {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
};

const Toko = () => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const [products, setProducts] = useState([]);
  const [settings, setSettings] = useState({
    whatsapp: '',
    logo: '',
    shop_name: 'Firefly Laptop Store',
    shop_tagline: 'Kurasi Laptop Second Lolos Uji Lab',
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const searchInputRef = useRef(null);

  useEffect(() => {
    fetchLaptops();
    fetchSettings();

    const laptopsSubscription = supabase
      .channel('toko-laptops-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'laptops' }, () => {
        fetchLaptops();
      })
      .subscribe();

    const settingsSubscription = supabase
      .channel('toko-settings-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, () => {
        fetchSettings();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(laptopsSubscription);
      supabase.removeChannel(settingsSubscription);
    };
  }, []);

  const fetchLaptops = async () => {
    try {
      const { data, error } = await supabase
        .from('laptops')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const transformedData = (data || []).map((laptop) => ({
        id: laptop.id,
        name: laptop.nama || '',
        brand: laptop.kategori || 'Laptop',
        category: laptop.kategori || 'Lainnya',
        price: Number(laptop.harga) || 0,
        processor: laptop.processor || 'Internal',
        ram: laptop.ram || '-',
        storage: laptop.storage || '-',
        display: laptop.display || '-',
        battery: laptop.battery_health || '-',
        condition_text: laptop.condition_physical || '-',
        features: laptop.features || '-',
        hook: laptop.hook_description || '',
        images: [
          laptop.link_gambar,
          ...(laptop.images ? laptop.images.split(',') : []),
        ].filter((url) => url && url.trim() !== ''),
        summary: laptop.deskripsi || '',
        description: laptop.deskripsi || '',
        link_gambar: laptop.link_gambar || '',
      }));

      setProducts(transformedData);
    } catch (error) {
      console.error('Error fetching laptops:', error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase.from('settings').select('*').limit(1).maybeSingle();
      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        setSettings({
          whatsapp: data.whatsapp || '',
          logo: data.logo || '',
          shop_name: data.shop_name || 'Firefly Laptop Store',
          shop_tagline: data.shop_tagline || 'Kurasi Laptop Second Lolos Uji Lab',
        });
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  const categories = useMemo(() => {
    const cats = [...new Set(products.map((p) => p.category).filter(Boolean))];
    return cats.sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((product) => {
      const matchesCategory = activeCategory === 'all' || product.category === activeCategory;
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.brand.toLowerCase().includes(q) ||
        product.processor.toLowerCase().includes(q) ||
        product.ram.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [products, activeCategory, searchQuery, sortBy]);

  const buildWhatsAppUrl = (product) => {
    const raw = (settings.whatsapp || '').replace(/[^0-9]/g, '');
    const msg = product
      ? `Halo ${settings.shop_name}, saya tertarik dengan unit *${product.name}* (${formatRupiah(
        product.price
      )}). Apakah unit masih tersedia?`
      : `Halo ${settings.shop_name}, saya ingin konsultasi rekomendasi laptop di etalase.`;
    const encoded = encodeURIComponent(msg);
    if (!raw) return `https://wa.me/?text=${encoded}`;
    const normalized = raw.startsWith('0') ? `62${raw.slice(1)}` : raw;
    return `https://wa.me/${normalized}?text=${encoded}`;
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setActiveCategory('all');
    setSortBy('newest');
  };

  const handleViewDetails = (product) => {
    setSelectedProduct({ ...product, whatsapp: settings.whatsapp });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedProduct(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-200 overflow-x-hidden">
      {/* Ambient Background & Subtle Animated Fireflies */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148, 163, 184, 0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.25) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />
        <div className="absolute -top-32 left-1/4 h-[420px] w-[640px] rounded-full bg-cyan-500/10 blur-[130px]" />
        <div className="absolute bottom-10 right-1/4 h-[360px] w-[460px] rounded-full bg-emerald-500/10 blur-[130px]" />

        {[15, 38, 62, 85].map((leftPct, idx) => (
          <span
            key={leftPct}
            className="firefly"
            style={{
              left: `${leftPct}%`,
              opacity: 0,
              animation: `firefly-fly ${17 + idx * 2.5}s infinite ease-in-out`,
              animationDelay: `${idx * 1.3}s`,
            }}
          />
        ))}
      </div>

      {/* Unified Header Navbar */}
      <Navbar logo={settings.logo} />

      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-24 sm:px-6 lg:px-8">
        {/* =========================================================
            1. COMPACT BENTO SHOWCASE HERO (/toko)
           ========================================================= */}
        <section className="grid grid-cols-1 items-center gap-6 rounded-3xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl sm:p-7 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              <span className="font-mono text-xs font-bold text-emerald-400">
                {products.length} UNIT TERSEDIA
              </span>
            </div>

            <h1 className="font-display mt-3 text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
              Etalase Laptop{' '}
              <span className="bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent">
                Kurasi Lab
              </span>
            </h1>

            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-300">
              {settings.shop_tagline ||
                'Unit pilihan lolos uji 24-titik Reality Lab. Arahkan kursor atau tahan ikon pada HP untuk melihat keterangan tiap tombol.'}
            </p>

            {/* Icon-Only Quick Action Strip with Hover/Hold Hint */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <IconHint
                title="Cari Unit Cepat"
                description="Klik untuk langsung mengetik merek, prosesor, atau RAM"
              >
                <button
                  type="button"
                  onClick={() => searchInputRef.current?.focus()}
                  aria-label="Fokus ke pencarian unit"
                  className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20 transition-all hover:bg-cyan-400"
                >
                  <Search className="h-5 w-5" />
                </button>
              </IconHint>

              <IconHint
                title="Tanya Teknisi (WhatsApp)"
                description="Konsultasi budget & rekomendasi unit via WhatsApp"
              >
                <a
                  href={buildWhatsAppUrl(null)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Konsultasi WhatsApp"
                  className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-400 transition-all hover:bg-emerald-500 hover:text-slate-950"
                >
                  <MessageCircle className="h-5 w-5" />
                </a>
              </IconHint>

              <IconHint
                title="Standar Uji Lab 24-Titik"
                description="Lihat bagaimana setiap laptop diaudit sebelum dijual"
              >
                <Link
                  to="/landing"
                  aria-label="Lihat standar uji lab"
                  className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-700 bg-slate-950/75 text-slate-200 transition-all hover:border-cyan-400 hover:text-cyan-300"
                >
                  <ShieldCheck className="h-5 w-5 text-cyan-400" />
                </Link>
              </IconHint>

              <span className="ml-1 font-mono text-[11px] text-slate-400">
                Hover / tahan ikon untuk info fungsi
              </span>
            </div>
          </div>

          {/* Animated SVG Showcase Visual */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-xl">
              <img
                src={isLight ? '/images/toko-showcase-light.svg' : '/images/toko-showcase.svg'}
                alt="Animasi etalase laptop Firefly dengan kurva sinyal dan indikator QC"
                className="block h-auto w-full"
              />
            </div>
          </div>
        </section>

        {/* =========================================================
            2. ICON-ONLY FILTER, SEARCH & SORT BENTO TOOLBAR
           ========================================================= */}
        <section
          aria-label="Pencarian dan filter katalog"
          className="mt-6 flex flex-col gap-3 rounded-3xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur-xl lg:flex-row lg:items-center lg:justify-between"
        >
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari merek, prosesor, RAM..."
              aria-label="Cari laptop"
              className="h-11 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 pl-10 pr-10 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
            {searchQuery && (
              <IconHint title="Bersihkan Pencarian" description="Hapus kata kunci yang diketik" align="right">
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Bersihkan pencarian"
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </IconHint>
            )}
          </div>

          {/* Icon-Only Category & Sort Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
            {/* Category Icon Buttons */}
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter kategori">
              <IconHint title="Semua Kategori" description={`Tampilkan seluruh ${products.length} unit tersedia`}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === 'all'}
                  aria-label="Semua kategori"
                  onClick={() => setActiveCategory('all')}
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl border transition-all ${activeCategory === 'all'
                      ? 'border-cyan-400 bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                      : 'border-slate-700/80 bg-slate-950/75 text-slate-300 hover:border-cyan-400/60 hover:text-cyan-300'
                    }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
              </IconHint>

              {categories.map((cat) => {
                const CatIcon = getCategoryIcon(cat);
                const isActive = activeCategory === cat;
                return (
                  <IconHint
                    key={cat}
                    title={`Kategori: ${cat}`}
                    description="Filter unit berdasarkan kategori ini"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Kategori ${cat}`}
                      onClick={() => setActiveCategory(cat)}
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl border transition-all ${isActive
                          ? 'border-cyan-400 bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                          : 'border-slate-700/80 bg-slate-950/75 text-slate-300 hover:border-cyan-400/60 hover:text-cyan-300'
                        }`}
                    >
                      <CatIcon className="h-4 w-4" />
                    </button>
                  </IconHint>
                );
              })}
            </div>

            <div className="h-6 w-px bg-slate-800 hidden sm:block" />

            {/* Sort & Reset Icon Buttons */}
            <div className="flex items-center gap-1.5">
              <IconHint title="Urutkan: Terbaru" description="Tampilkan unit yang baru masuk lab" align="right">
                <button
                  type="button"
                  aria-label="Urutkan terbaru"
                  onClick={() => setSortBy('newest')}
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl border transition-all ${sortBy === 'newest'
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                      : 'border-slate-700/80 bg-slate-950/75 text-slate-300 hover:border-slate-600'
                    }`}
                >
                  <Clock className="h-4 w-4" />
                </button>
              </IconHint>

              <IconHint title="Urutkan: Termurah" description="Susun dari harga paling terjangkau" align="right">
                <button
                  type="button"
                  aria-label="Urutkan harga termurah"
                  onClick={() => setSortBy('price-asc')}
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl border transition-all ${sortBy === 'price-asc'
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                      : 'border-slate-700/80 bg-slate-950/75 text-slate-300 hover:border-slate-600'
                    }`}
                >
                  <ArrowDownNarrowWide className="h-4 w-4" />
                </button>
              </IconHint>

              <IconHint title="Urutkan: Termahal" description="Susun dari spesifikasi & harga tertinggi" align="right">
                <button
                  type="button"
                  aria-label="Urutkan harga termahal"
                  onClick={() => setSortBy('price-desc')}
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl border transition-all ${sortBy === 'price-desc'
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                      : 'border-slate-700/80 bg-slate-950/75 text-slate-300 hover:border-slate-600'
                    }`}
                >
                  <ArrowUpWideNarrow className="h-4 w-4" />
                </button>
              </IconHint>

              {(searchQuery || activeCategory !== 'all' || sortBy !== 'newest') && (
                <IconHint title="Reset Filter" description="Kembalikan tampilan ke seluruh stok" align="right">
                  <button
                    type="button"
                    aria-label="Reset filter"
                    onClick={handleResetFilters}
                    className="flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/10 text-rose-400 transition-all hover:bg-rose-500 hover:text-white"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </IconHint>
              )}
            </div>
          </div>
        </section>

        {/* =========================================================
            3. MODERN BENTO PRODUCT GRID
           ========================================================= */}
        <section className="mt-8">
          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-96 animate-pulse rounded-3xl border border-slate-800 bg-slate-900/60 p-5"
                />
              ))}
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => {
                const thumb = product.images?.[0] || product.link_gambar;
                return (
                  <article
                    key={product.id}
                    className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur-xl transition-all hover:-translate-y-1 hover:border-cyan-500/45"
                  >
                    <div>
                      {/* Thumbnail Frame */}
                      <div
                        onClick={() => handleViewDetails(product)}
                        className="relative aspect-[16/10] cursor-pointer overflow-hidden rounded-2xl border border-slate-800 bg-slate-950"
                      >
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={product.name}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-600">
                            <Laptop className="h-12 w-12" />
                          </div>
                        )}

                        <span className="absolute left-3 top-3 rounded-xl border border-slate-700/80 bg-slate-950/85 px-2.5 py-1 font-mono text-[11px] font-bold text-cyan-300 backdrop-blur-md">
                          {product.category}
                        </span>

                        <span className="absolute bottom-3 right-3 rounded-xl bg-emerald-500 px-3 py-1 font-mono text-xs font-bold text-slate-950 shadow-lg">
                          {formatRupiah(product.price)}
                        </span>
                      </div>

                      {/* Title */}
                      <h2
                        onClick={() => handleViewDetails(product)}
                        className="font-display mt-4 cursor-pointer text-lg font-bold leading-snug text-slate-50 transition-colors group-hover:text-cyan-400"
                      >
                        {product.name}
                      </h2>

                      {/* Concise Icon Spec Grid (Tooltip on hover/hold) */}
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <IconHint title="Prosesor" description={product.processor} align="left">
                          <div className="flex w-full items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-2.5 py-2 text-xs text-slate-300">
                            <Cpu className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                            <span className="truncate font-medium">{product.processor}</span>
                          </div>
                        </IconHint>

                        <IconHint title="Memori RAM" description={`Kapasitas RAM: ${product.ram}`} align="right">
                          <div className="flex w-full items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-2.5 py-2 text-xs text-slate-300">
                            <Layers className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            <span className="truncate font-medium">{product.ram}</span>
                          </div>
                        </IconHint>

                        <IconHint title="Penyimpanan" description={`Storage: ${product.storage}`} align="left">
                          <div className="flex w-full items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-2.5 py-2 text-xs text-slate-300">
                            <HardDrive className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                            <span className="truncate font-medium">{product.storage}</span>
                          </div>
                        </IconHint>

                        <IconHint title="Kesehatan Baterai" description={`Kondisi baterai: ${product.battery}`} align="right">
                          <div className="flex w-full items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-2.5 py-2 text-xs text-slate-300">
                            <BatteryCharging className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            <span className="truncate font-medium">{product.battery}</span>
                          </div>
                        </IconHint>
                      </div>
                    </div>

                    {/* Icon-First Action Bar */}
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3.5">
                      <IconHint title="Detail & Galeri Foto" description="Buka spesifikasi lengkap & seluruh foto unit" position="top" align="left">
                        <button
                          type="button"
                          onClick={() => handleViewDetails(product)}
                          aria-label={`Lihat detail ${product.name}`}
                          className="flex h-11 items-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 text-xs font-bold text-slate-200 transition-all hover:border-cyan-400 hover:text-cyan-300"
                        >
                          <Eye className="h-4 w-4 text-cyan-400" />
                          <span>Detail</span>
                        </button>
                      </IconHint>

                      <IconHint title="Order via WhatsApp" description="Chat langsung dengan admin untuk unit ini" position="top" align="right">
                        <a
                          href={buildWhatsAppUrl(product)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Pesan ${product.name} via WhatsApp`}
                          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-400"
                        >
                          <MessageCircle className="h-5 w-5" />
                        </a>
                      </IconHint>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-3xl border border-slate-800 bg-slate-900/80 px-6 py-16 text-center backdrop-blur-xl">
              <Sparkles className="mx-auto h-12 w-12 text-cyan-400" />
              <h2 className="font-display mt-4 text-2xl font-bold text-slate-50">
                {searchQuery || activeCategory !== 'all'
                  ? 'Unit Tidak Ditemukan'
                  : 'Belum Ada Stok di Etalase'}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
                {searchQuery || activeCategory !== 'all'
                  ? 'Coba ganti kata kunci atau reset filter kategori.'
                  : 'Stok laptop kurasi terbaru akan segera muncul di sini.'}
              </p>
              {(searchQuery || activeCategory !== 'all') && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-cyan-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset Filter
                </button>
              )}
            </div>
          )}
        </section>
      </main>

      <Footer whatsapp={settings.whatsapp} />

      <ProductDetailModal
        product={selectedProduct}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </div>
  );
};

export default Toko;