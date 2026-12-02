"use client";

import React from "react";
import type { SalesDailyBucket } from "@/types";

function formatCompactChartAmount(amount: number): string {
  if (amount <= 0) return "Rp 0";
  if (amount >= 1_000_000) {
    const jt = (amount / 1_000_000)
      .toFixed(1)
      .replace(".", ",")
      .replace(/,0$/, "");
    return `${jt}jt`;
  }
  if (amount >= 1000) {
    const rb = (amount / 1000)
      .toFixed(1)
      .replace(".", ",")
      .replace(/,0$/, "");
    return `${rb}rb`;
  }
  return String(amount);
}

interface WeeklyTrendChartProps {
  dailyBuckets: SalesDailyBucket[];
}

/**
 * Grafik batang 7 hari (Senin–Minggu) untuk mode Laporan Penjualan Mingguan.
 */
export function WeeklyTrendChart({ dailyBuckets }: WeeklyTrendChartProps) {
  const maxBucketAmount = Math.max(
    1,
    ...dailyBuckets.map((day) => day.totalAmount)
  );

  return (
    <div className="rounded-xl bg-ceashyr-field/70 border border-ceashyr-border p-4 md:p-5">
      <div className="relative h-48 pt-6 pb-1 flex flex-col justify-end">
        {/* Garis grid referensi horizontal tipis */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-6 bottom-7 flex flex-col justify-between"
        >
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="w-full border-t border-dashed border-ceashyr-border"
            />
          ))}
        </div>

        <div className="relative z-10 grid grid-cols-7 gap-2 h-full items-end">
          {dailyBuckets.map((day) => {
            const heightPx =
              day.totalAmount > 0
                ? Math.max(
                    12,
                    Math.round((day.totalAmount / maxBucketAmount) * 116)
                  )
                : 4;
            return (
              <div
                key={day.dateKey}
                className="flex flex-col items-center justify-end h-full gap-1.5"
              >
                <span
                  className={`font-mono tabular-nums text-xs ${
                    day.isPeak
                      ? "font-medium text-ceashyr-orange"
                      : day.totalAmount > 0
                        ? "text-ceashyr-secondary"
                        : "text-ceashyr-muted"
                  }`}
                >
                  {formatCompactChartAmount(day.totalAmount)}
                </span>
                <div
                  style={{ height: `${heightPx}px` }}
                  className={`w-7 sm:w-9 rounded-t-md rounded-b-sm transition-colors duration-150 ease-ceashyr ${
                    day.totalAmount === 0
                      ? "bg-ceashyr-border-strong"
                      : day.isPeak
                        ? "bg-ceashyr-orange"
                        : "bg-ceashyr-ink/25"
                  }`}
                />
                <span
                  className={`text-xs ${
                    day.isPeak
                      ? "font-medium text-ceashyr-orange"
                      : "text-ceashyr-muted"
                  }`}
                >
                  {day.shortDayLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
