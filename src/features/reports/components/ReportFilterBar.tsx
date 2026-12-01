"use client";

import React from "react";
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@/components/layout/SidebarIcons";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import type { ReportPeriodType } from "@/types";

interface ReportFilterBarProps {
  periodType: ReportPeriodType;
  anchorDateKey: string;
  todayKey: string;
  includeOcrReports: boolean;
  savedOcrCount: number;
  isEmpty: boolean;
  shortPeriodLabel: string;
  onPeriodTypeChange: (next: ReportPeriodType) => void;
  onShiftPeriod: (direction: -1 | 1) => void;
  onAnchorDateChange: (dateKey: string) => void;
  onIncludeOcrChange: (checked: boolean) => void;
}

/**
 * Toolbar filter periode (Harian/Mingguan), tanggal, dan toggle penggabungan Rekap OCR.
 */
export function ReportFilterBar({
  periodType,
  anchorDateKey,
  todayKey,
  includeOcrReports,
  savedOcrCount,
  isEmpty,
  shortPeriodLabel,
  onPeriodTypeChange,
  onShiftPeriod,
  onAnchorDateChange,
  onIncludeOcrChange,
}: ReportFilterBarProps) {
  const periodPillLabel = isEmpty
    ? `Nihil · ${shortPeriodLabel}`
    : periodType === "daily"
      ? `Harian · ${shortPeriodLabel}`
      : shortPeriodLabel;

  return (
    <SurfaceCard
      as="section"
      ariaLabel="Filter periode laporan"
      className="p-3.5 md:px-4 md:py-3 flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex flex-wrap items-center gap-2.5 md:gap-3">
        {/* Toggle Harian vs Mingguan */}
        <div
          role="group"
          aria-label="Pilih tipe periode"
          className="inline-flex rounded-lg bg-ceashyr-field border border-ceashyr-border p-1 gap-1"
        >
          <button
            type="button"
            onClick={() => onPeriodTypeChange("daily")}
            className={`h-7 px-3 rounded-md text-xs font-medium transition-[background-color,color] duration-150 ease-ceashyr ${
              periodType === "daily"
                ? "bg-ceashyr-cream text-ceashyr-ink shadow-ceashyr-card"
                : "text-ceashyr-muted hover:text-ceashyr-ink"
            }`}
          >
            Harian
          </button>
          <button
            type="button"
            onClick={() => onPeriodTypeChange("weekly")}
            className={`h-7 px-3 rounded-md text-xs font-medium transition-[background-color,color] duration-150 ease-ceashyr ${
              periodType === "weekly"
                ? "bg-ceashyr-cream text-ceashyr-ink shadow-ceashyr-card"
                : "text-ceashyr-muted hover:text-ceashyr-ink"
            }`}
          >
            Mingguan
          </button>
        </div>

        {/* Pemilih Tanggal / Minggu */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onShiftPeriod(-1)}
            aria-label={
              periodType === "daily" ? "Hari sebelumnya" : "Minggu sebelumnya"
            }
            className="w-9 h-9 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-secondary hover:text-ceashyr-ink hover:bg-ceashyr-field flex items-center justify-center transition-colors duration-150 ease-ceashyr"
          >
            <ChevronLeftIcon className="w-4 h-4" />
          </button>

          <input
            type="date"
            value={anchorDateKey}
            aria-label="Pilih tanggal referensi laporan"
            onChange={(e) => {
              if (e.target.value) {
                onAnchorDateChange(e.target.value);
              }
            }}
            className="h-9 px-3 rounded-lg bg-ceashyr-field border border-ceashyr-border font-mono text-xs font-medium text-ceashyr-ink focus:outline-none focus:bg-ceashyr-cream focus:border-ceashyr-orange cursor-pointer"
          />

          <button
            type="button"
            onClick={() => onShiftPeriod(1)}
            aria-label={
              periodType === "daily" ? "Hari berikutnya" : "Minggu berikutnya"
            }
            className="w-9 h-9 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-secondary hover:text-ceashyr-ink hover:bg-ceashyr-field flex items-center justify-center transition-colors duration-150 ease-ceashyr"
          >
            <ChevronRightIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onAnchorDateChange(todayKey)}
            className="h-9 px-3 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-secondary hover:text-ceashyr-ink hover:bg-ceashyr-field text-xs font-medium transition-colors duration-150 ease-ceashyr whitespace-nowrap"
          >
            {periodType === "daily" ? "Hari ini" : "Minggu ini"}
          </button>
        </div>

        {/* Sumber Data */}
        <div className="flex flex-wrap items-center gap-3 md:pl-3 md:border-l md:border-ceashyr-border text-xs font-medium text-ceashyr-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-ceashyr-green-soft text-ceashyr-green inline-flex items-center justify-center">
              <CheckIcon className="w-3 h-3" />
            </span>
            <span>Transaksi kasir (POS)</span>
          </span>

          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-ceashyr-ink">
            <input
              type="checkbox"
              checked={includeOcrReports}
              onChange={(e) => onIncludeOcrChange(e.target.checked)}
              className="w-3.5 h-3.5 accent-ceashyr-forest rounded"
            />
            <span>
              Gabungkan rekap OCR
              {savedOcrCount > 0 ? ` (${savedOcrCount})` : ""}
            </span>
          </label>
        </div>
      </div>

      <span
        className={`px-2.5 py-1 rounded-md border font-mono text-xs font-medium whitespace-nowrap ${
          isEmpty
            ? "bg-ceashyr-amber-bg border-ceashyr-amber-border text-ceashyr-amber-ink"
            : "bg-ceashyr-green-soft border-ceashyr-green/30 text-ceashyr-green"
        }`}
      >
        {periodPillLabel}
      </span>
    </SurfaceCard>
  );
}
