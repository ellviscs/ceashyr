"use client";

import React from "react";
import { DownloadIcon } from "@/components/layout/SidebarIcons";
import type { ReportPeriodType } from "@/types";

interface DownloadActionButtonsProps {
  isEmpty: boolean;
  periodType?: ReportPeriodType;
  isExportingPdf: boolean;
  onDownloadCsv: () => void;
  onDownloadPdf: () => void;
  variant?: "header" | "panel";
}

/**
 * Tombol unduh laporan PDF resmi dan CSV/Excel untuk header halaman laporan.
 */
export function DownloadActionButtons({
  isEmpty,
  periodType = "daily",
  isExportingPdf,
  onDownloadCsv,
  onDownloadPdf,
  variant = "header",
}: DownloadActionButtonsProps) {
  const pdfLabel = isExportingPdf
    ? "Menyiapkan PDF..."
    : isEmpty
      ? "Unduh PDF nihil"
      : variant === "panel" && periodType === "weekly"
        ? "Unduh PDF mingguan"
        : variant === "panel"
          ? "Unduh PDF resmi"
          : "Unduh PDF";

  const csvLabel = isEmpty ? "Unduh CSV nihil" : "Unduh CSV";

  const containerClass =
    variant === "panel"
      ? "grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-ceashyr-border"
      : "flex flex-wrap items-center gap-2";

  return (
    <div className={containerClass}>
      <button
        type="button"
        onClick={onDownloadCsv}
        className={`inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr ${
          variant === "panel" ? "order-2" : ""
        }`}
      >
        <DownloadIcon className="w-3.5 h-3.5" />
        <span>{csvLabel}</span>
      </button>

      <button
        type="button"
        onClick={onDownloadPdf}
        disabled={isExportingPdf}
        className={`inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-60 ${
          variant === "panel" ? "order-1" : ""
        }`}
      >
        <DownloadIcon className="w-3.5 h-3.5" />
        <span>{pdfLabel}</span>
      </button>
    </div>
  );
}
