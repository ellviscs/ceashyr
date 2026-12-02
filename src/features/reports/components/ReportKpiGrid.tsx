"use client";

import React from "react";
import { KpiCard } from "@/components/ui/KpiCard";
import { formatRupiah } from "@/lib/formatters";
import type { SalesReportData } from "@/types";

interface ReportKpiGridProps {
  report: SalesReportData;
}

/**
 * 4 Kartu KPI ringkasan Laporan Penjualan (Pendapatan, Transaksi, Item, dan Puncak/Terlaris).
 */
export function ReportKpiGrid({ report }: ReportKpiGridProps) {
  const isWeekly = report.periodType === "weekly";

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
      <KpiCard
        label="Total pendapatan"
        value={formatRupiah(report.totalRevenue, true)}
        valueTone="orange"
        valueClassName="text-xl md:text-2xl"
        subtitle={
          report.isEmpty ? (
            "Belum ada pemasukan"
          ) : isWeekly ? (
            <span className="font-mono tabular-nums">
              {report.activeDaysCount} hari aktif ·{" "}
              {formatRupiah(report.averagePerActiveDay, true)} / hari
            </span>
          ) : (
            <span className="font-mono tabular-nums">
              Rata-rata {formatRupiah(report.averagePerTransaction, true)} / nota
            </span>
          )
        }
      />

      <KpiCard
        label="Jumlah transaksi"
        value={`${report.totalTransactions} Nota`}
        valueTone="ink"
        valueClassName="text-xl md:text-2xl"
        subtitle={
          report.isEmpty ? (
            "Tidak ada transaksi tercatat"
          ) : (
            <span className="font-mono tabular-nums">
              Rata-rata {formatRupiah(report.averagePerTransaction, true)} / nota
            </span>
          )
        }
      />

      <KpiCard
        label="Total item terjual"
        value={`${report.totalItemsSold} pcs`}
        valueTone="ink"
        valueClassName="text-xl md:text-2xl"
        subtitle={
          <span className="font-mono tabular-nums">
            {report.productRecap.length} jenis produk terjual
          </span>
        }
      />

      {isWeekly ? (
        <KpiCard
          label="Hari tertinggi"
          value={report.peakDay ? report.peakDay.fullDateLabel : "—"}
          valueClassName="font-sans text-base md:text-lg truncate"
          subtitle={
            report.peakDay ? (
              <span className="font-mono tabular-nums">
                {formatRupiah(report.peakDay.totalAmount, true)} ·{" "}
                {report.peakDay.transactionCount} nota
              </span>
            ) : (
              "Belum ada data"
            )
          }
        />
      ) : (
        <KpiCard
          label="Produk terlaris"
          value={report.topProduct ? report.topProduct.productName : "—"}
          valueClassName="font-sans text-base md:text-lg truncate"
          subtitle={
            report.topProduct ? (
              <span className="font-mono tabular-nums">
                {report.topProduct.qtySold} pcs ·{" "}
                {formatRupiah(report.topProduct.subtotal, true)}
              </span>
            ) : (
              "Belum ada data"
            )
          }
        />
      )}
    </div>
  );
}
