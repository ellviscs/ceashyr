"use client";

import { useCallback, useEffect, useState } from "react";

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "color-scheme";
const THEME_EVENT = "ceashyr-theme-change";

function readStoredPreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    if (val === "light" || val === "dark") return val;
  } catch {
    // Abaikan jika localStorage diblokir
  }
  return "system";
}

function readSystemDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function applyThemeToDom(pref: ThemePreference): void {
  if (typeof document === "undefined") return;
  const metaContent = pref === "system" ? "light dark" : pref;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", metaContent);
  }
  document.documentElement.dataset.theme = pref;
}

/**
 * Hook sinkronisasi tema Light / Dark / System berbasis `<meta name="color-scheme">` & `localStorage`.
 * Tidak pernah menghapus preferensi eksplisit user saat OS berubah mengikuti tema yang sama.
 */
export function useTheme() {
  const [preference, setPreferenceState] = useState<ThemePreference>("system");
  const [systemDark, setSystemDark] = useState<boolean>(false);

  useEffect(() => {
    const initialPref = readStoredPreference();
    setPreferenceState(initialPref);
    setSystemDark(readSystemDark());
    applyThemeToDom(initialPref);

    const mediaQuery = window.matchMedia?.("(prefers-color-scheme: dark)");
    const handleMediaChange = (e: MediaQueryListEvent) => {
      setSystemDark(e.matches);
    };
    mediaQuery?.addEventListener?.("change", handleMediaChange);

    const handleStorage = (e: StorageEvent) => {
      if (e.key !== null && e.key !== STORAGE_KEY) return;
      const next = readStoredPreference();
      setPreferenceState(next);
      applyThemeToDom(next);
    };

    const handleCustomSync = () => {
      const next = readStoredPreference();
      setPreferenceState(next);
      applyThemeToDom(next);
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(THEME_EVENT, handleCustomSync);

    return () => {
      mediaQuery?.removeEventListener?.("change", handleMediaChange);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(THEME_EVENT, handleCustomSync);
    };
  }, []);

  const resolvedTheme: ResolvedTheme =
    preference === "system" ? (systemDark ? "dark" : "light") : preference;

  const setPreference = useCallback((next: ThemePreference) => {
    try {
      if (next === "system") {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, next);
      }
    } catch {
      // Tetap terapkan di DOM meski penyimpanan persisten diblokir
    }
    setPreferenceState(next);
    applyThemeToDom(next);
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);

  const toggleTheme = useCallback(() => {
    const currentResolved: ResolvedTheme =
      preference === "system" ? (systemDark ? "dark" : "light") : preference;
    const target: ResolvedTheme = currentResolved === "dark" ? "light" : "dark";
    const systemResolved: ResolvedTheme = systemDark ? "dark" : "light";
    setPreference(target === systemResolved ? "system" : target);
  }, [preference, systemDark, setPreference]);

  return {
    preference,
    resolvedTheme,
    systemDark,
    setPreference,
    toggleTheme,
  };
}
