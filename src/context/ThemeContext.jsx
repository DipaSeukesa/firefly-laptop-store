import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext({
  theme: 'recommended',
  setTheme: () => {},
});

const VALID_THEMES = ['recommended', 'dark', 'light'];
const STORAGE_KEY = 'firefly_theme_mode';

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return VALID_THEMES.includes(saved) ? saved : 'recommended';
    } catch {
      return 'recommended';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.classList.remove('theme-recommended', 'theme-dark', 'theme-light');
    root.classList.add(`theme-${theme}`);
    root.style.colorScheme = theme === 'light' ? 'light' : 'dark';

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', theme === 'light' ? '#f8fafc' : '#020617');
    }

    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Abaikan jika storage dibatasi
    }
  }, [theme]);

  const setTheme = (nextTheme) => {
    if (VALID_THEMES.includes(nextTheme)) {
      setThemeState(nextTheme);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
