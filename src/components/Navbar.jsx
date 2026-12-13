/* global __APP_VERSION__ */
import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  LayoutDashboard,
  ChevronDown,
  Wallet,
  Laptop,
  Package,
  LogOut,
  Store,
  Sparkles,
  UserCircle,
  FolderKanban
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import ThemeSwitcher from './ThemeSwitcher';

const Navbar = ({ logo }) => {

  const [show, setShow] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isOpen, setIsOpen] = useState(false); // Untuk Dropdown
  const dropdownRef = useRef(null);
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

  // Gunakan pengecekan agar jika variabel belum siap, aplikasi tidak crash
  const version = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'loading...';

  // Handle Klik di luar dropdown untuk menutup
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const controlNavbar = () => {
      if (window.scrollY > lastScrollY && window.scrollY > 100) {
        setShow(false);
        setIsOpen(false); // Tutup dropdown saat scroll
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
    };
    checkUser();

    // Listen perubahan auth (login/logout)
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      setIsAdmin(!!session);
    });

    return () => authListener.subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setIsOpen(false);
    navigate('/'); // Kembali ke Home setelah logout
  };

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-transform duration-300 
      ${show ? 'translate-y-0' : '-translate-y-full'} 
      bg-slate-900/60 backdrop-blur-xl border-b border-white/10`}>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5">
        <div className="relative flex items-center justify-between gap-2">

          {/* 1. Bagian Kiri: Logo & Slogan */}
          <Link to="/" className="flex items-center gap-3 hover:opacity-85 transition-opacity group shrink-0">
            {logo ? (
              <img src={logo} alt="Logo" className="h-9 sm:h-10 w-auto object-contain transition-transform group-hover:scale-105" />
            ) : (
              <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-cyan-500/35 bg-slate-900 text-amber-400 shadow-lg shadow-cyan-500/10">
                <Sparkles className="h-5 w-5 transition-transform duration-300 group-hover:scale-110" />
              </div>
            )}

            <div className="flex flex-col leading-tight">
              <span className="font-display text-base sm:text-lg font-bold text-slate-50 tracking-tight">
                Firefly <span className="text-cyan-400">System</span>
              </span>
              <span className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em]">
                v.{version}
              </span>
            </div>
          </Link>

          {/* 2. Bagian Tengah: Judul + Sublabel Simetris (Tanpa Ikon) */}
          <div className="flex flex-col items-center justify-center text-center pointer-events-none select-none md:absolute md:left-1/2 md:-translate-x-1/2">
            <h2 className="font-display text-sm sm:text-base font-bold tracking-tight text-slate-50 leading-none">
              {currentPage.title}
            </h2>
            <span className="hidden sm:block font-mono text-[10px] font-bold tracking-[0.18em] text-slate-400 uppercase mt-1 leading-none">
              {currentPage.subtitle}
            </span>
            <span className={`mt-1.5 h-[2px] w-10 sm:w-12 rounded-full bg-gradient-to-r ${currentPage.bar} opacity-85`} />
          </div>

          {/* 3. Bagian Kanan: Toko, ThemeSwitcher, Auth & Workspace Dropdown */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <Link
              to="/toko"
              aria-label="Toko"
              className={`flex h-10 items-center gap-1.5 rounded-xl border px-3 transition-all text-xs font-semibold ${
                location.pathname === '/toko' || location.pathname === '/lapak'
                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-700/80 bg-slate-900/70 text-slate-200 hover:border-cyan-400/50 hover:text-cyan-300'
              }`}
            >
              <Store size={16} />
              <span className="hidden sm:inline">Toko</span>
            </Link>

            {/* Kontrol Tema Header (Icon + Dropdown) */}
            <ThemeSwitcher />

            {!isAdmin ? (
              // Tampilan jika BELUM login
              <Link
                to="/admin/login"
                aria-label="Admin Login"
                className="flex h-10 items-center gap-2 px-3.5 sm:px-4 rounded-xl 
                           bg-slate-900/80 border border-slate-700/80 text-slate-100 
                           hover:bg-cyan-500 hover:text-slate-950 hover:border-cyan-400 transition-all text-xs sm:text-sm font-semibold"
              >
                <Lock size={16} />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            ) : (
              // Tampilan jika SUDAH login (DROPDOWN)
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setIsOpen(!isOpen)}
                  className="flex h-10 items-center gap-2 px-3.5 sm:px-4 rounded-xl 
                             bg-cyan-500 text-slate-950 hover:bg-cyan-400 
                             transition-all duration-300 text-xs sm:text-sm font-bold shadow-lg shadow-cyan-500/20"
                >
                  <LayoutDashboard size={17} />
                  <span className="hidden md:inline">My Workspace</span>
                  <ChevronDown size={15} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu Items */}
                {isOpen && (
                  <div className="absolute right-0 mt-3 w-56 rounded-2xl bg-slate-900 border border-white/10 
                                  shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                    <div className="p-2 border-b border-white/5 bg-white/5">
                      <p className="text-[10px] uppercase tracking-widest text-slate-400 px-3 py-1">Management</p>
                    </div>

                    <Link to="/landing" onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-sm text-slate-200 hover:bg-white/10 transition-colors">
                      <UserCircle size={18} className="text-cyan-400" />
                      Profile
                    </Link>

                    <Link to="/projects" onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-sm text-slate-200 hover:bg-white/10 transition-colors">
                      <FolderKanban size={18} className="text-amber-400" />
                      Projects & Alat
                    </Link>

                    <Link to="/assets" onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-sm text-slate-200 hover:bg-white/10 transition-colors">
                      <Package size={18} className="text-cyan-400" />
                      Gudang Aset
                    </Link>

                    <Link to="/finance" onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-sm text-slate-200 hover:bg-white/10 transition-colors">
                      <Wallet size={18} className="text-emerald-400" />
                      Uang Manager
                    </Link>

                    <Link to="/admin/dashboard" onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-sm text-slate-200 hover:bg-white/10 transition-colors">
                      <Laptop size={18} className="text-blue-400" />
                      Stok Laptop
                    </Link>

                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-colors border-t border-white/5">
                      <LogOut size={18} />
                      Keluar Akun
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>
      </div>
    </nav>
  );
};

export default Navbar;