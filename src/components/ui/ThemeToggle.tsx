"use client";

import React from "react";
import {
  MonitorIcon,
  MoonIcon,
  SunIcon,
} from "@/components/layout/SidebarIcons";
import { type ThemePreference, useTheme } from "@/hooks/useTheme";

interface ThemeToggleProps {
  variant?: "compact" | "segmented";
  iconOnly?: boolean;
  className?: string;
}

const SEGMENT_OPTIONS: Array<{
  key: ThemePreference;
  label: string;
  title: string;
}> = [
  { key: "system", label: "Sistem", title: "Ikuti tema sistem" },
  { key: "light", label: "Terang", title: "Mode terang (kertas hangat)" },
  { key: "dark", label: "Gelap", title: "Mode gelap (grafit hangat)" },
];

/**
 * Kontrol pergantian tema Light / Dark / System dengan pencegahan FOUC.
 */
export function ThemeToggle({
  variant = "compact",
  iconOnly = false,
  className = "",
}: ThemeToggleProps) {
  const { preference, resolvedTheme, setPreference, toggleTheme } = useTheme();

  if (variant === "segmented") {
    return (
      <div
        role="group"
        aria-label="Pilih tema tampilan"
        className={`grid grid-cols-3 gap-1 p-1 rounded-lg bg-ceashyr-field border border-ceashyr-border ${className}`.trim()}
      >
        {SEGMENT_OPTIONS.map((opt) => {
          const isActive = preference === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setPreference(opt.key)}
              aria-pressed={isActive}
              title={opt.title}
              className={`h-7 px-2 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1 transition-[background-color,color] duration-150 ease-ceashyr ${
                isActive
                  ? "bg-ceashyr-cream text-ceashyr-ink shadow-ceashyr-card"
                  : "text-ceashyr-muted hover:text-ceashyr-ink"
              }`}
            >
              {opt.key === "system" && <MonitorIcon className="w-3.5 h-3.5 shrink-0" />}
              {opt.key === "light" && <SunIcon className="w-3.5 h-3.5 shrink-0" />}
              {opt.key === "dark" && <MoonIcon className="w-3.5 h-3.5 shrink-0" />}
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const nextActionLabel =
    resolvedTheme === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={nextActionLabel}
      title={nextActionLabel}
      className={`${
        iconOnly ? "w-9 px-0" : "px-2.5"
      } h-9 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-secondary hover:text-ceashyr-ink hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr inline-flex items-center justify-center gap-1.5 text-xs font-medium shrink-0 ${className}`.trim()}
    >
      {resolvedTheme === "dark" ? (
        <SunIcon className="w-4 h-4 shrink-0" />
      ) : (
        <MoonIcon className="w-4 h-4 shrink-0" />
      )}
      {!iconOnly && (
        <span>{resolvedTheme === "dark" ? "Terang" : "Gelap"}</span>
      )}
    </button>
  );
}
