"use client";

import React from "react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { formatPercentId, formatRupiah } from "@/lib/formatters";
import type { SalesReportData } from "@/types";

interface ReportProductRecapPanelProps {
  report: SalesReportData;
}

/**
 * Kolom kanan laporan: rekap penjualan per produk & metadata berkas ekspor.
 */
export function ReportProductRecapPanel({
  report,
}: ReportProductRecapPanelProps) {
  const isWeekly = report.periodType === "weekly";

  return (
    <SurfaceCard as="aside" className="lg:col-span-4 p-5 md:p-6 space-y-4">
      <h2 className="text-base font-medium text-ceashyr-ink">
        {report.isEmpty ? "Ringkasan laporan nihil" : "Rekap per produk"}
      </h2>

      <div className="rounded-xl bg-ceashyr-field border border-dashed border-ceashyr-border-strong p-4">
        <p className="text-sm font-medium text-ceashyr-ink">
          {report.isEmpty
            ? "Status periode: Nihil (Rp 0)"
            : isWeekly
              ? `Ringkasan mingguan (${report.weekLabel})`
              : "Siap dilaporkan ke HIMATEKPAL ITS"}
        </p>
        <p className="font-mono text-xs text-ceashyr-muted mt-1 break-all">
          {report.isEmpty
            ? "Dokumen tetap sah untuk arsip nol transaksi"
            : `${report.fileBaseName}.pdf`}
        </p>
      </div>

      {report.isEmpty ? (
        <div className="space-y-3">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-ceashyr-field border-y border-ceashyr-border text-ceashyr-muted">
                <th className="text-left py-2 px-3 font-medium">Produk</th>
                <th className="text-right py-2 px-3 font-medium">Terjual</th>
                <th className="text-right py-2 px-3 font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td
                  colSpan={3}
                  className="py-6 px-3 text-center text-ceashyr-muted border-b border-ceashyr-border"
                >
                  Tidak ada produk terjual pada {report.shortPeriodLabel}
                </td>
              </tr>
              <tr className="bg-ceashyr-field font-medium text-ceashyr-ink">
                <td className="py-2.5 px-3">Total pendapatan</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  0 pcs
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  Rp 0
                </td>
              </tr>
            </tbody>
          </table>

          <div className="rounded-lg bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink px-3.5 py-2.5 text-xs leading-relaxed">
            File PDF dan CSV tetap mencantumkan kop resmi, periode laporan,
            ringkasan 0 nota / Rp 0, dan keterangan nihil.
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {report.productRecap.map((item, idx) => (
            <div
              key={item.key}
              className="rounded-xl bg-ceashyr-field/70 border border-ceashyr-border p-3 space-y-2"
            >
              <div className="flex items-start justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-ceashyr-ink truncate">
                    {item.productName}
                  </p>
                  <p className="font-mono tabular-nums text-[11px] text-ceashyr-muted mt-0.5">
                    {item.qtySold} pcs × {formatRupiah(item.unitPrice, true)} ·{" "}
                    {formatPercentId(item.revenueSharePct)}
                  </p>
                </div>
                <span className="font-mono tabular-nums font-medium text-ceashyr-ink shrink-0">
                  {formatRupiah(item.subtotal, true)}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-ceashyr-border overflow-hidden">
                <div
                  style={{
                    width: `${Math.min(100, Math.max(3, item.revenueSharePct))}%`,
                  }}
                  className={`h-full rounded-full ${
                    idx === 0 ? "bg-ceashyr-orange" : "bg-ceashyr-ink/30"
                  }`}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-xl bg-ceashyr-field/60 border border-ceashyr-border px-3.5 py-3 text-xs text-ceashyr-secondary space-y-1">
        <p className="font-medium text-ceashyr-ink">Format ekspor</p>
        <p>
          PDF A4 resmi berisi ringkasan, tabel produk, nota, dan tanda tangan.
        </p>
        <p>
          CSV UTF-8 siap dibuka langsung di Microsoft Excel tanpa koneksi
          internet.
        </p>
      </div>
    </SurfaceCard>
  );
}
