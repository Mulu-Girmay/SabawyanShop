import { useEffect, useState } from 'react';

const STORAGE_KEY = 'sabawyan-theme';

export function getInitialTheme() {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === 'dark' || stored === 'light') return stored;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(theme) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

export function useTheme() {
  const [theme, setThemeState] = useState(getInitialTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const onSync = (e) => {
      if (e.detail === 'dark' || e.detail === 'light') {
        setThemeState(e.detail);
      }
    };
    window.addEventListener('sabawyan-theme', onSync);
    return () => window.removeEventListener('sabawyan-theme', onSync);
  }, []);

  const setTheme = (next) => {
    const resolved = next === 'dark' ? 'dark' : 'light';
    window.localStorage.setItem(STORAGE_KEY, resolved);
    applyTheme(resolved);
    setThemeState(resolved);
    window.dispatchEvent(new CustomEvent('sabawyan-theme', { detail: resolved }));
  };

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  return { theme, isDark: theme === 'dark', setTheme, toggleTheme };
}
