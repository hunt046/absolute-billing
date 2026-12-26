'use client';

import { useCallback, useEffect, useState } from 'react';

export function useTheme() {
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setTheme(isDark ? 'dark' : 'light');
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      const root = document.documentElement;

      root.classList.add('theme-switching');
      root.classList.toggle('dark', next === 'dark');
      root.style.colorScheme = next;
      localStorage.setItem('afc_theme', next);

      // Flush styles synchronously so all elements switch in a single paint frame
      void window.getComputedStyle(root).color;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          root.classList.remove('theme-switching');
        });
      });

      return next;
    });
  }, []);

  return { theme, toggleTheme };
}
