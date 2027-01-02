/* global __APP_VERSION__ */
import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  Menu,
  Wallet,
  Laptop,
  Package,
  LogOut,
  Store,
  Sparkles,
  UserCircle,
  FolderKanban,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import ThemeSwitcher from './ThemeSwitcher';
import IconHint from './IconHint';

const WORKSPACE_DOCK_KEY = 'firefly_workspace_dock_open';
const DEFAULT_STORE_LOGO = 'https://res.cloudinary.com/beuxkf8t/image/upload/v1798172891/logo.png';

const WORKSPACE_ITEMS = [
  {
    to: '/toko',
    label: 'Toko',
    shortLabel: 'Toko',
    mobileLabel: 'Toko',
    description: 'Etalase katalog laptop',
    Icon: Store,
    color: 'text-cyan-400',
    activePill: 'bg-cyan-500/20 text-cyan-200 font-bold',
    activeMini: 'bg-cyan-500/25 text-cyan-300',
  },
  {
    to: '/projects',
    label: 'Projects & Alat',
    shortLabel: 'Projects',
    mobileLabel: 'Project',
    description: 'Daftar project & kebutuhan alat',
    Icon: FolderKanban,
    color: 'text-amber-400',
    activePill: 'bg-amber-500/20 text-amber-200 font-bold',
    activeMini: 'bg-amber-500/25 text-amber-300',
  },
  {
    to: '/assets',
    label: 'Gudang Aset',
    shortLabel: 'Gudang Aset',
    mobileLabel: 'Aset',
    description: 'Stok fisik & Reality Lab 6-Zona',
    Icon: Package,
    color: 'text-cyan-400',
    activePill: 'bg-cyan-500/20 text-cyan-200 font-bold',
    activeMini: 'bg-cyan-500/25 text-cyan-300',
  },
  {
    to: '/finance',
    label: 'Uang Manager',
    shortLabel: 'Uang Manager',
    mobileLabel: 'Finance',
    description: 'Arus kas, multi-dompet & anggaran',
    Icon: Wallet,
    color: 'text-emerald-400',
    activePill: 'bg-emerald-500/20 text-emerald-200 font-bold',
    activeMini: 'bg-emerald-500/25 text-emerald-300',
  },
  {
    to: '/landing',
    label: 'Profile',
    shortLabel: 'Profile',
    mobileLabel: 'Profile',
    description: 'Profil & standar uji Reality Lab',
    Icon: UserCircle,
    color: 'text-sky-400',
    activePill: 'bg-sky-500/20 text-sky-200 font-bold',
    activeMini: 'bg-sky-500/25 text-sky-300',
  },
];

const Navbar = ({ logo = DEFAULT_STORE_LOGO }) => {
  const [show, setShow] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);
  const [dockOpen, setDockOpen] = useState(() => {
    try {
      const saved = localStorage.getItem(WORKSPACE_DOCK_KEY);
      return saved !== 'false';
    } catch {
      return true;
    }
  });
  const navigate = useNavigate();
  const location = useLocation();

  const pageMetaMap = {
    '/': { title: 'Home', subtitle: 'COMMAND HUB', bar: 'from-cyan-400 to-emerald-400' },
    '/toko': { title: 'Toko', subtitle: 'KATALOG LAPTOP', bar: 'from-cyan-400 to-blue-400' },
    '/lapak': { title: 'Toko', subtitle: 'KATALOG LAPTOP', bar: 'from-cyan-400 to-blue-400' },
    '/finance': { title: 'Finance', subtitle: 'ARUS KAS & DOMPET', bar: 'from-emerald-400 to-cyan-400' },
    '/assets': { title: 'Gudang Aset', subtitle: 'REALITY LAB 6-ZONA', bar: 'from-cyan-400 to-amber-400' },
    '/projects': { title: 'Projects', subtitle: 'ALAT & EKSEKUSI', bar: 'from-amber-400 to-cyan-400' },
    '/landing': { title: 'Profile', subtitle: 'STANDAR UJI LAB', bar: 'from-emerald-400 to-cyan-400' },
    '/admin/dashboard': { title: 'Stok Laptop', subtitle: 'MANAJEMEN ETALASE', bar: 'from-blue-400 to-cyan-400' },
    '/admin/login': { title: 'Admin', subtitle: 'PORTAL AKSES', bar: 'from-slate-400 to-cyan-400' },
  };
  const currentPage = pageMetaMap[location.pathname] || {
    title: 'Firefly',
    subtitle: 'SYSTEM',
    bar: 'from-cyan-400 to-emerald-400',
  };

  const version = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'loading...';

  const toggleDock = (nextVal) => {
    setDockOpen(nextVal);
    try {
      localStorage.setItem(WORKSPACE_DOCK_KEY, String(nextVal));
    } catch {
      // Abaikan jika storage penuh
    }
  };

  // Seamless push-content ala Gmail (expanded 14rem vs mini rail 4.5rem)
  useEffect(() => {
    document.body.classList.remove('has-workspace-sidebar', 'has-workspace-sidebar-mini');
    if (isAdmin) {
      document.body.classList.add(
        dockOpen ? 'has-workspace-sidebar' : 'has-workspace-sidebar-mini'
      );
    }
    return () => {
      document.body.classList.remove('has-workspace-sidebar', 'has-workspace-sidebar-mini');
    };
  }, [isAdmin, dockOpen]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const controlNavbar = () => {
      // Di mobile saja auto-hide saat scroll; di desktop tetap menempel seamless seperti Gmail
      if (window.innerWidth < 768 && window.scrollY > lastScrollY && window.scrollY > 100) {
        setShow(false);
      } else {
        setShow(true);
      }
      setLastScrollY(window.scrollY);
    };
    window.addEventListener('scroll', controlNavbar);
    return () => window.removeEventListener('scroll', controlNavbar);
  }, [lastScrollY]);

  useEffect(() => {
    const checkUser = async () => {
      const { data } = await supabase.auth.getSession();
      setIsAdmin(!!data.session);
      setUserEmail(data.session?.user?.email || '');
    };
    checkUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      setIsAdmin(!!session);
      setUserEmail(session?.user?.email || '');
    });

    return () => authListener.subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    setAccountMenuOpen(false);
    await supabase.auth.signOut();
    navigate('/');
  };

  const accountInitial = (userEmail || 'A').charAt(0).toUpperCase();
  const accountName = userEmail ? userEmail.split('@')[0] : 'Admin';

  return (
    <>
      {/* --- TOP HEADER BAR SEAMLESS ALA GMAIL --- */}
      <nav
        className={`app-top-navbar fixed top-0 left-0 right-0 z-50 h-14 sm:h-16 transition-transform duration-300 
        ${show ? 'translate-y-0' : '-translate-y-full md:translate-y-0'} 
        bg-slate-950`}
      >
        <div className="h-full px-3 sm:px-5 flex items-center justify-between gap-2">
          {/* 1. Kiri: Hamburger Toggle (Desktop) + Brand Logo */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
            {isAdmin && (
              <IconHint
                title="Menu Utama"
                description={dockOpen ? 'Perkecil ke mode ikon' : 'Perluas sidebar workspace'}
                align="left"
              >
                <button
                  type="button"
                  onClick={() => toggleDock(!dockOpen)}
                  aria-label="Toggle Menu Utama"
                  className="hidden md:flex h-10 w-10 items-center justify-center rounded-full text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <Menu size={20} />
                </button>
              </IconHint>
            )}

            <Link to="/" className="flex items-center gap-2 sm:gap-2.5 hover:opacity-85 transition-opacity group">
              {logo ? (
                <img
                  src={logo}
                  alt="Logo"
                  className="h-7 sm:h-9 w-auto object-contain transition-transform group-hover:scale-105"
                />
              ) : (
                <div className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl border border-cyan-500/35 bg-slate-900 text-amber-400">
                  <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform duration-300 group-hover:scale-110" />
                </div>
              )}

              <div className="flex flex-col leading-tight">
                <span className="font-display text-[13px] sm:text-lg font-bold text-slate-50 tracking-tight whitespace-nowrap">
                  Firefly <span className="text-cyan-400">System</span>
                </span>
                <span className="font-mono text-[8.5px] sm:text-[10px] font-bold text-slate-400 tracking-normal sm:tracking-[0.14em] whitespace-nowrap">
                  v.{version}
                </span>
              </div>
            </Link>
          </div>

          {/* 2. Tengah: Judul Halaman Selalu Center (Mobile & Desktop) */}
          <div className="flex flex-col items-center justify-center text-center pointer-events-none select-none absolute left-1/2 -translate-x-1/2 min-w-0">
            <h2 className="font-display text-xs sm:text-base font-bold tracking-tight text-slate-50 leading-none truncate max-w-[105px] sm:max-w-none">
              {currentPage.title}
            </h2>
            <span className="hidden sm:block font-mono text-[10px] font-bold tracking-[0.18em] text-slate-400 uppercase mt-1 leading-none">
              {currentPage.subtitle}
            </span>
            <span className={`mt-1 sm:mt-1.5 h-[2px] w-7 sm:w-12 rounded-full bg-gradient-to-r ${currentPage.bar} opacity-85`} />
          </div>

          {/* 3. Kanan: Toko (hanya jika belum login), ThemeSwitcher, & Avatar Akun */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {!isAdmin && (
              <IconHint title="Toko" description="Buka etalase katalog laptop" align="right">
                <Link
                  to="/toko"
                  aria-label="Toko"
                  className={`flex h-9 items-center gap-1.5 rounded-full px-2.5 sm:px-3 transition-all text-xs font-semibold ${
                    location.pathname === '/toko' || location.pathname === '/lapak'
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Store size={16} />
                  <span className="hidden sm:inline">Toko</span>
                </Link>
              </IconHint>
            )}

            <ThemeSwitcher />

            {!isAdmin ? (
              <IconHint title="Admin Login" description="Masuk ke My Workspace" align="right">
                <Link
                  to="/admin/login"
                  aria-label="Admin Login"
                  className="flex h-9 items-center gap-1.5 px-2.5 sm:px-3.5 rounded-full 
                             bg-slate-900 border border-slate-700/80 text-slate-100 
                             hover:bg-cyan-500 hover:text-slate-950 hover:border-cyan-400 transition-all text-xs font-semibold"
                >
                  <Lock size={14} />
                  <span className="hidden sm:inline">Admin</span>
                </Link>
              </IconHint>
            ) : (
              <div className="relative" ref={accountMenuRef}>
                <IconHint
                  title={accountName}
                  description={userEmail || 'Akun Admin Aktif'}
                  align="right"
                >
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    aria-label="Akun Saya"
                    className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 font-display text-xs sm:text-sm font-bold ring-2 ring-white/15 hover:ring-cyan-400/60 transition-all"
                  >
                    {accountInitial}
                  </button>
                </IconHint>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2.5 w-64 rounded-2xl border border-white/10 bg-slate-900/95 p-3 shadow-2xl backdrop-blur-xl">
                    <div className="flex items-center gap-3 pb-3 border-b border-white/10">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 font-display text-base font-bold">
                        {accountInitial}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-slate-100">
                          {accountName}
                        </div>
                        <div className="truncate text-[11px] text-slate-400">
                          {userEmail || 'Admin Aktif'}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-2 w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <LogOut size={15} />
                      <span>Keluar Akun</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* --- DESKTOP: SEAMLESS LEFT RAIL / SIDEBAR ALA GMAIL (EXPANDED vs MINI ICON RAIL) --- */}
      {isAdmin && (
        <aside
          aria-label="Navigasi My Workspace"
          className={`hidden md:flex fixed left-0 top-16 bottom-0 z-40 flex-col bg-slate-950 transition-all duration-200 ${
            dockOpen ? 'w-56 px-3 py-3' : 'w-[72px] px-2 py-3 items-center'
          }`}
        >
          <div className={`flex flex-col gap-1 w-full ${dockOpen ? '' : 'items-center'}`}>
            {WORKSPACE_ITEMS.map(
              ({ to, label, shortLabel, description, Icon, color, activePill, activeMini }) => {
                const isActive =
                  location.pathname === to || (to === '/toko' && location.pathname === '/lapak');

                if (!dockOpen) {
                  return (
                    <IconHint key={to} title={label} description={description} align="left">
                      <Link
                        to={to}
                        aria-label={label}
                        className={`flex h-11 w-11 items-center justify-center rounded-full transition-all ${
                          isActive
                            ? activeMini
                            : 'text-slate-400 hover:bg-white/10 hover:text-slate-100'
                        }`}
                      >
                        <Icon size={20} className={isActive ? '' : color} />
                      </Link>
                    </IconHint>
                  );
                }

                return (
                  <Link
                    key={to}
                    to={to}
                    className={`flex items-center gap-3.5 rounded-full px-4 py-2.5 text-[13px] transition-all ${
                      isActive
                        ? activePill
                        : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    <Icon size={18} className={`shrink-0 ${isActive ? '' : color}`} />
                    <span className="truncate">{shortLabel}</span>
                  </Link>
                );
              }
            )}
          </div>
        </aside>
      )}

      {/* --- MOBILE (HP): SEAMLESS DOCKED BOTTOM BAR RAMPING ALA INSTAGRAM --- */}
      {isAdmin && (
        <nav
          aria-label="Navigasi Workspace Mobile"
          className="app-bottom-navbar md:hidden fixed bottom-0 left-0 right-0 z-50 min-h-[44px] bg-slate-950 border-t border-slate-800 px-1.5 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] flex items-center"
        >
          <div className="w-full flex items-center justify-around">
            {WORKSPACE_ITEMS.map(({ to, label, mobileLabel, description, Icon, color }) => {
              const isActive =
                location.pathname === to || (to === '/toko' && location.pathname === '/lapak');
              return (
                <IconHint
                  key={to}
                  title={label}
                  description={description}
                  position="top"
                  className="flex-1 flex items-center justify-center"
                >
                  <Link
                    to={to}
                    aria-label={label}
                    className={`inline-flex flex-col items-center justify-center rounded-full px-3 py-0.5 transition-all ${
                      isActive
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <Icon size={17} className={isActive ? 'text-cyan-300' : color} />
                    <span className="mt-0.5 text-[10px] font-semibold leading-none truncate max-w-full">
                      {mobileLabel}
                    </span>
                  </Link>
                </IconHint>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
};

export default Navbar;
