import React from "react";

export type KpiValueTone = "ink" | "orange" | "green";

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  valueTone?: KpiValueTone;
  valueClassName?: string;
}

const TONE_CLASSES: Record<KpiValueTone, string> = {
  ink: "text-ceashyr-ink",
  orange: "text-ceashyr-orange",
  green: "text-ceashyr-green",
};

/**
 * Kartu ringkasan KPI standar pada Beranda dan Laporan Penjualan.
 */
export function KpiCard({
  label,
  value,
  subtitle,
  valueTone = "ink",
  valueClassName = "text-2xl md:text-[28px]",
}: KpiCardProps) {
  return (
    <div className="rounded-xl bg-ceashyr-cream border border-ceashyr-border p-4 md:p-5 shadow-ceashyr-card">
      <p className="text-xs font-medium text-ceashyr-muted">{label}</p>
      <p
        className={`font-mono tabular-nums tracking-[-0.02em] leading-none font-medium mt-2 ${valueClassName} ${TONE_CLASSES[valueTone]}`}
      >
        {value}
      </p>
      {subtitle && (
        <p className="text-xs text-ceashyr-muted mt-2">{subtitle}</p>
      )}
    </div>
  );
}
