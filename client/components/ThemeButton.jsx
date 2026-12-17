import React, { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';
export default function ThemeButton() {
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('relay-theme') === 'dark';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try {
      localStorage.setItem('relay-theme', dark ? 'dark' : 'light');
    } catch {
      // The toggle still works when browser storage is disabled.
    }
  }, [dark]);
  return (
    <button
      className="theme"
      aria-label="Dark mode"
      aria-pressed={dark}
      title={dark ? 'Use light mode' : 'Use dark mode'}
      onClick={() => setDark(!dark)}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
