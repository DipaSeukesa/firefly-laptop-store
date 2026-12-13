import React, { useState, useRef, useEffect } from 'react';
import { Check, Moon, Sparkles, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const THEME_OPTIONS = [
  {
    id: 'recommended',
    label: 'Rekomendasi',
    icon: Sparkles,
    description: 'Obsidian Lab (Standar Firefly)',
    iconColor: 'text-amber-400',
  },
  {
    id: 'dark',
    label: 'Dark Mode',
    icon: Moon,
    description: 'Gelap kontras tinggi OLED',
    iconColor: 'text-cyan-400',
  },
  {
    id: 'light',
    label: 'Light Mode',
    icon: Sun,
    description: 'Terang bersih siang hari',
    iconColor: 'text-amber-500',
  },
];

const ThemeSwitcher = () => {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const activeOption =
    THEME_OPTIONS.find((opt) => opt.id === theme) || THEME_OPTIONS[0];
  const ActiveIcon = activeOption.icon;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title={`Tema: ${activeOption.label}`}
        aria-label="Pilih tema tampilan"
        aria-expanded={open}
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/85 text-slate-100 transition-all hover:border-cyan-400/60 hover:text-cyan-300"
      >
        <ActiveIcon className={`h-4 w-4 ${activeOption.iconColor}`} />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Pilihan mode tema"
          className="theme-dock-surface absolute right-0 mt-2.5 w-56 overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/95 p-1.5 shadow-2xl backdrop-blur-xl z-[80]"
        >
          <div className="px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Mode Tampilan
          </div>
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;
            const isActive = theme === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                onClick={() => {
                  setTheme(option.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors ${
                  isActive
                    ? 'bg-cyan-500/15 text-cyan-300'
                    : 'text-slate-200 hover:bg-slate-800/70'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 shrink-0 ${option.iconColor}`} />
                  <div>
                    <div className="text-xs font-bold">{option.label}</div>
                    <div className="text-[11px] text-slate-400">
                      {option.description}
                    </div>
                  </div>
                </div>
                {isActive && <Check className="h-4 w-4 shrink-0 text-cyan-400" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ThemeSwitcher;
