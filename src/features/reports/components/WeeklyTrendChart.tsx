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
    <div className="rounded-xl bg-ceashyr-field border border-ceashyr-border p-4">
      <div className="grid grid-cols-7 gap-2 h-28 items-end pt-4">
        {dailyBuckets.map((day) => {
          const heightPx =
            day.totalAmount > 0
              ? Math.max(
                  10,
                  Math.round((day.totalAmount / maxBucketAmount) * 64)
                )
              : 4;
          return (
            <div
              key={day.dateKey}
              className="flex flex-col items-center justify-end h-full gap-1.5"
            >
              <span
                className={`font-mono tabular-nums text-[11px] ${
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
                className={`w-7 sm:w-8 rounded-t-md rounded-b-sm transition-[height,background-color] duration-200 ease-ceashyr ${
                  day.totalAmount === 0
                    ? "bg-ceashyr-border-strong"
                    : day.isPeak
                      ? "bg-ceashyr-orange"
                      : "bg-ceashyr-forest"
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
  );
}
