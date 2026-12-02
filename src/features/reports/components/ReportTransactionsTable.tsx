"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  FileTextIcon,
  PencilIcon,
} from "@/components/layout/SidebarIcons";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { formatRupiah, formatTimeId } from "@/lib/formatters";
import type { SalesReportData } from "@/types";
import { WeeklyTrendChart } from "./WeeklyTrendChart";

interface ReportTransactionsTableProps {
  report: SalesReportData;
  weeklyTab: "daily_recap" | "transactions";
  hasOutOfRangeActivity: boolean;
  latestActivityDateKey: string | null;
  onWeeklyTabChange: (tab: "daily_recap" | "transactions") => void;
  onSwitchToWeekly: () => void;
  onJumpToDate: (dateKey: string) => void;
  onEditTransaction?: (transactionId: string) => void;
}

/**
 * Kolom kiri laporan: rincian nota transaksi harian atau rekap & tren mingguan.
 */
export function ReportTransactionsTable({
  report,
  weeklyTab,
  hasOutOfRangeActivity,
  latestActivityDateKey,
  onWeeklyTabChange,
  onSwitchToWeekly,
  onJumpToDate,
  onEditTransaction,
}: ReportTransactionsTableProps) {
  const isWeekly = report.periodType === "weekly";

  return (
    <SurfaceCard as="section" className="lg:col-span-8 p-5 md:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-medium text-ceashyr-ink">
          {isWeekly
            ? "Tren & rekap penjualan mingguan"
            : `Rincian transaksi harian (${report.totalTransactions} nota)`}
        </h2>

        {isWeekly && !report.isEmpty ? (
          <div className="inline-flex rounded-lg bg-ceashyr-field border border-ceashyr-border p-1 gap-1">
            <button
              type="button"
              onClick={() => onWeeklyTabChange("daily_recap")}
              className={`h-7 px-3 rounded-md text-xs font-medium transition-[background-color,color] duration-150 ease-ceashyr ${
                weeklyTab === "daily_recap"
                  ? "bg-ceashyr-cream text-ceashyr-ink shadow-ceashyr-card"
                  : "text-ceashyr-muted hover:text-ceashyr-ink"
              }`}
            >
              Rekap per hari
            </button>
            <button
              type="button"
              onClick={() => onWeeklyTabChange("transactions")}
              className={`h-7 px-3 rounded-md text-xs font-medium transition-[background-color,color] duration-150 ease-ceashyr ${
                weeklyTab === "transactions"
                  ? "bg-ceashyr-cream text-ceashyr-ink shadow-ceashyr-card"
                  : "text-ceashyr-muted hover:text-ceashyr-ink"
              }`}
            >
              Daftar {report.totalTransactions} nota
            </button>
          </div>
        ) : (
          <span className="font-mono text-xs text-ceashyr-muted">
            {report.shortPeriodLabel}
          </span>
        )}
      </div>

      {report.isEmpty ? (
        <div className="rounded-xl border border-dashed border-ceashyr-border-strong bg-ceashyr-field/50 p-7 md:p-10 text-center space-y-3">
          <div className="w-11 h-11 mx-auto rounded-xl bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink flex items-center justify-center">
            <FileTextIcon className="w-5 h-5" />
          </div>

          <h3 className="text-sm md:text-base font-medium text-ceashyr-ink">
            Belum ada transaksi pada periode ini
          </h3>
          <p className="text-xs text-ceashyr-secondary max-w-md mx-auto leading-relaxed">
            Tidak ditemukan catatan penjualan pada{" "}
            <strong className="font-medium text-ceashyr-ink">
              {report.periodTitle}
            </strong>
            . Pilih tanggal lain, beralih ke periode mingguan, atau unduh
            Laporan Nihil untuk arsip KWU.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {hasOutOfRangeActivity && latestActivityDateKey ? (
              <button
                type="button"
                onClick={() => onJumpToDate(latestActivityDateKey)}
                className="h-9 px-4 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                Buka tanggal data terakhir
              </button>
            ) : (
              <Link
                href="/kasir"
                className="h-9 px-4 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr inline-flex items-center gap-1.5"
              >
                <span>Buka halaman kasir</span>
                <ArrowRightIcon className="w-3.5 h-3.5" />
              </Link>
            )}
            {!isWeekly && (
              <button
                type="button"
                onClick={onSwitchToWeekly}
                className="h-9 px-4 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
              >
                Lihat periode mingguan
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {isWeekly && <WeeklyTrendChart dailyBuckets={report.dailyBuckets} />}

          {isWeekly && weeklyTab === "daily_recap" ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-ceashyr-field border-y border-ceashyr-border text-ceashyr-muted">
                    <th className="text-left py-2.5 px-3 font-medium">
                      Hari &amp; tanggal
                    </th>
                    <th className="text-right py-2.5 px-3 font-medium">
                      Transaksi
                    </th>
                    <th className="text-right py-2.5 px-3 font-medium">
                      Item terjual
                    </th>
                    <th className="text-right py-2.5 px-3 font-medium">
                      Total pendapatan
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {report.dailyBuckets.map((day) => {
                    const isZero = day.transactionCount === 0;
                    return (
                      <tr
                        key={day.dateKey}
                        className={`border-b border-ceashyr-border hover:bg-ceashyr-field/40 transition-colors duration-150 ease-ceashyr ${
                          isZero ? "text-ceashyr-muted" : "text-ceashyr-ink"
                        }`}
                      >
                        <td className="py-2.5 px-3">
                          <span className={day.isPeak ? "font-medium" : ""}>
                            {day.fullDateLabel}
                          </span>
                          {day.isPeak && (
                            <span className="ml-2 px-2 py-0.5 rounded-md bg-ceashyr-peach text-ceashyr-peach-ink text-[11px] font-medium">
                              Tertinggi
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {day.transactionCount} Nota
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {day.totalItems} pcs
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono tabular-nums font-medium ${
                            day.isPeak ? "text-ceashyr-orange" : ""
                          }`}
                        >
                          {formatRupiah(day.totalAmount, true)}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-ceashyr-field border-t border-ceashyr-border-strong font-medium text-ceashyr-ink">
                    <td className="py-2.5 px-3">
                      Total mingguan ({report.weekLabel})
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {report.totalTransactions} Nota
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {report.totalItemsSold} pcs
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-ceashyr-orange">
                      {formatRupiah(report.totalRevenue, true)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-ceashyr-field border-y border-ceashyr-border text-ceashyr-muted">
                    <th className="text-left py-2.5 px-3 font-medium">
                      No. nota
                    </th>
                    <th className="text-left py-2.5 px-3 font-medium">Waktu</th>
                    <th className="text-left py-2.5 px-3 font-medium">
                      Rincian item
                    </th>
                    <th className="text-right py-2.5 px-3 font-medium">Qty</th>
                    <th className="text-right py-2.5 px-3 font-medium">Total</th>
                    {onEditTransaction && (
                      <th className="text-right py-2.5 px-3 font-medium">Aksi</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {report.entries.map((entry) => {
                    const itemsText = entry.items
                      .map((i) => `${i.productName} (${i.qty})`)
                      .join(", ");
                    return (
                      <tr
                        key={entry.id}
                        className="border-b border-ceashyr-border text-ceashyr-ink hover:bg-ceashyr-field/40 transition-colors duration-150 ease-ceashyr"
                      >
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-ceashyr-field border border-ceashyr-border font-mono text-xs font-medium text-ceashyr-ink">
                            {entry.code}
                          </span>
                          {entry.source === "ocr" && (
                            <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded bg-ceashyr-green-soft text-ceashyr-green font-mono text-xs font-medium">
                              OCR
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-ceashyr-muted">
                          {isWeekly
                            ? `${entry.dateKey} ${formatTimeId(entry.createdAt)}`
                            : formatTimeId(entry.createdAt)}
                        </td>
                        <td className="py-2.5 px-3 text-ceashyr-secondary">
                          {itemsText}
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap font-mono tabular-nums">
                          {entry.totalItems} pcs
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium whitespace-nowrap">
                          {formatRupiah(entry.totalAmount, true)}
                        </td>
                        {onEditTransaction && (
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            {entry.source === "kasir" && (
                              <button
                                type="button"
                                onClick={() => onEditTransaction(entry.id)}
                                aria-label={`Edit catatan ${entry.code}`}
                                className="h-7 px-2.5 rounded-md bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-[11px] font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr inline-flex items-center gap-1"
                              >
                                <PencilIcon className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                  <tr className="bg-ceashyr-field border-t border-ceashyr-border-strong font-medium text-ceashyr-ink">
                    <td colSpan={3} className="py-2.5 px-3">
                      Total periode ({report.shortPeriodLabel})
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {report.totalItemsSold} pcs
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-ceashyr-orange">
                      {formatRupiah(report.totalRevenue, true)}
                    </td>
                    {onEditTransaction && <td className="py-2.5 px-3" />}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </SurfaceCard>
  );
}
