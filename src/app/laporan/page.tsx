"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CalendarIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  DownloadIcon,
  FileTextIcon,
  InfoIcon,
  LockIcon,
} from "@/components/layout/SidebarIcons";
import {
  formatDateShortId,
  formatPercentId,
  formatRupiah,
  formatTimeId,
} from "@/lib/formatters";
import { downloadSalesReportCsv } from "@/lib/reports/export-csv";
import { downloadSalesReportPdf } from "@/lib/reports/export-pdf";
import {
  buildSalesReport,
  getLatestActivityDateKey,
  parseLocalDateKey,
  shiftDateKey,
  toLocalDateKey,
} from "@/lib/reports/sales-report";
import {
  getOcrReports,
  getSession,
  getTransactions,
} from "@/lib/storage/repository";
import type {
  OcrReportRecord,
  ReportPeriodType,
  SalesReportData,
  SessionState,
  Transaction,
} from "@/types";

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

/**
 * Halaman Laporan Penjualan Harian & Mingguan untuk Ketua KWU (US-15).
 */
export default function LaporanPenjualanPage() {
  const [todayKey] = useState<string>(() => toLocalDateKey(new Date()));
  const [session, setSession] = useState<SessionState | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [ocrReports, setOcrReports] = useState<OcrReportRecord[]>([]);

  const [periodType, setPeriodType] = useState<ReportPeriodType>("daily");
  const [anchorDateKey, setAnchorDateKey] = useState<string>(todayKey);
  const [includeOcrReports, setIncludeOcrReports] = useState<boolean>(false);
  const [weeklyTab, setWeeklyTab] = useState<"daily_recap" | "transactions">(
    "daily_recap"
  );

  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [downloadBanner, setDownloadBanner] = useState<{
    fileName: string;
    summary: string;
  } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    setSession(getSession());
    setTransactions(getTransactions());
    setOcrReports(getOcrReports());
  }, []);

  const savedOcrCount = useMemo(
    () => ocrReports.filter((rep) => rep.status === "saved").length,
    [ocrReports]
  );

  const report: SalesReportData = useMemo(
    () =>
      buildSalesReport({
        periodType,
        anchorDateKey,
        transactions,
        ocrReports,
        includeOcrReports,
        session,
      }),
    [periodType, anchorDateKey, transactions, ocrReports, includeOcrReports, session]
  );

  const latestActivityDateKey = useMemo(
    () => getLatestActivityDateKey(transactions, ocrReports, includeOcrReports),
    [transactions, ocrReports, includeOcrReports]
  );

  const hasOutOfRangeActivity = Boolean(
    latestActivityDateKey &&
      (latestActivityDateKey < report.startDateKey ||
        latestActivityDateKey > report.endDateKey)
  );

  const handlePeriodTypeChange = (nextType: ReportPeriodType) => {
    setPeriodType(nextType);
    setDownloadBanner(null);
    setExportError(null);
  };

  const handleShiftPeriod = (direction: -1 | 1) => {
    const stepDays = periodType === "daily" ? 1 : 7;
    setAnchorDateKey((prev) => shiftDateKey(prev, direction * stepDays));
    setDownloadBanner(null);
    setExportError(null);
  };

  const handleDownloadCsv = () => {
    setExportError(null);
    try {
      const fileName = downloadSalesReportCsv(report);
      setDownloadBanner({
        fileName,
        summary: `${report.totalTransactions} nota · ${formatRupiah(
          report.totalRevenue,
          true
        )}`,
      });
    } catch {
      setExportError("Gagal mengekspor file CSV. Silakan coba kembali.");
    }
  };

  const handleDownloadPdf = async () => {
    setExportError(null);
    setIsExportingPdf(true);
    try {
      const fileName = await downloadSalesReportPdf(report);
      setDownloadBanner({
        fileName,
        summary: `${report.totalTransactions} nota · ${formatRupiah(
          report.totalRevenue,
          true
        )}`,
      });
    } catch {
      setExportError("Gagal membuat dokumen PDF laporan. Silakan coba kembali.");
    } finally {
      setIsExportingPdf(false);
    }
  };

  if (session?.role === "pengelola") {
    return (
      <AppShell
        role="pengelola"
        activeNav="kasir"
        email={session.email}
        title="Akses terbatas"
      >
        <div className="max-w-xl rounded-2xl bg-ceashyr-cream border border-ceashyr-amber-border p-6 shadow-ceashyr-card space-y-4">
          <div className="rounded-lg bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink px-4 py-3 text-sm font-medium flex items-start gap-2.5">
            <LockIcon className="w-4 h-4 mt-0.5 shrink-0" />
            <span>
              Halaman Laporan Penjualan hanya tersedia untuk Ketua KWU. Akun
              Pengelola memiliki akses Kasir, Rekap kertas, dan Daftar produk
              (mode lihat).
            </span>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/kasir"
              className="h-9 px-4 rounded-lg bg-ceashyr-orange text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
            >
              <span>Kembali ke kasir</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/rekap-kertas"
              className="h-9 px-4 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-xs font-medium inline-flex items-center gap-1.5 hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
            >
              <span>Buka rekap kertas</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const maxBucketAmount = Math.max(
    1,
    ...report.dailyBuckets.map((day) => day.totalAmount)
  );

  const csvButtonLabel = report.isEmpty ? "Unduh CSV nihil" : "Unduh CSV";
  const pdfButtonLabel = isExportingPdf
    ? "Menyiapkan PDF"
    : report.isEmpty
      ? "Unduh PDF nihil"
      : "Unduh PDF";

  return (
    <AppShell
      role="ketua_kwu"
      activeNav="laporan"
      email={session?.email}
      title="Laporan penjualan"
      subtitle="Rekap transaksi harian dan mingguan Kantin KWU HIMATEKPAL ITS untuk pelaporan ke himpunan"
      headerRightSlot={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="h-9 px-3.5 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr inline-flex items-center gap-1.5"
          >
            <DownloadIcon className="w-3.5 h-3.5" />
            <span>{csvButtonLabel}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExportingPdf}
            className="h-9 px-4 rounded-lg bg-ceashyr-orange text-white text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <DownloadIcon className="w-3.5 h-3.5" />
            <span>{pdfButtonLabel}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Bilah Filter Rentang Waktu */}
        <section
          aria-label="Filter periode laporan"
          className="rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-4 shadow-ceashyr-card flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-3">
            {/* Toggle Harian vs Mingguan */}
            <div
              role="group"
              aria-label="Pilih tipe periode"
              className="inline-flex rounded-lg bg-ceashyr-field border border-ceashyr-border p-1 gap-1"
            >
              <button
                type="button"
                onClick={() => handlePeriodTypeChange("daily")}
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
                onClick={() => handlePeriodTypeChange("weekly")}
                className={`h-7 px-3 rounded-md text-xs font-medium transition-[background-color,color] duration-150 ease-ceashyr ${
                  periodType === "weekly"
                    ? "bg-ceashyr-cream text-ceashyr-ink shadow-ceashyr-card"
                    : "text-ceashyr-muted hover:text-ceashyr-ink"
                }`}
              >
                Mingguan
              </button>
            </div>

            {/* Pemilih Tanggal Tunggal-Ikon */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleShiftPeriod(-1)}
                aria-label={
                  periodType === "daily"
                    ? "Hari sebelumnya"
                    : "Minggu sebelumnya"
                }
                className="w-9 h-9 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-secondary hover:text-ceashyr-ink hover:bg-ceashyr-field flex items-center justify-center transition-colors duration-150 ease-ceashyr"
              >
                <ChevronLeftIcon className="w-4 h-4" />
              </button>

              <label className="relative h-9 px-3 rounded-lg bg-ceashyr-field border border-ceashyr-border text-xs font-medium text-ceashyr-ink inline-flex items-center gap-2 cursor-pointer hover:border-ceashyr-border-strong transition-colors duration-150 ease-ceashyr">
                <CalendarIcon className="w-4 h-4 text-ceashyr-muted shrink-0" />
                <span className="whitespace-nowrap">
                  {periodType === "daily"
                    ? report.periodTitle
                    : report.shortPeriodLabel}
                </span>
                <input
                  type="date"
                  value={anchorDateKey}
                  aria-label="Pilih tanggal referensi laporan"
                  onChange={(e) => {
                    if (e.target.value) {
                      setAnchorDateKey(e.target.value);
                      setDownloadBanner(null);
                      setExportError(null);
                    }
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </label>

              <button
                type="button"
                onClick={() => handleShiftPeriod(1)}
                aria-label={
                  periodType === "daily"
                    ? "Hari berikutnya"
                    : "Minggu berikutnya"
                }
                className="w-9 h-9 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-secondary hover:text-ceashyr-ink hover:bg-ceashyr-field flex items-center justify-center transition-colors duration-150 ease-ceashyr"
              >
                <ChevronRightIcon className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setAnchorDateKey(todayKey);
                  setDownloadBanner(null);
                  setExportError(null);
                }}
                className="h-9 px-3 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-xs font-medium text-ceashyr-secondary hover:text-ceashyr-ink hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr whitespace-nowrap"
              >
                {periodType === "daily" ? "Hari ini" : "Minggu ini"}
              </button>
            </div>

            {/* Sumber Data */}
            <label className="inline-flex items-center gap-2 text-xs text-ceashyr-secondary md:pl-3 md:border-l md:border-ceashyr-border cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeOcrReports}
                onChange={(e) => {
                  setIncludeOcrReports(e.target.checked);
                  setDownloadBanner(null);
                }}
                className="w-4 h-4 accent-ceashyr-forest rounded"
              />
              <span>
                Gabungkan rekap OCR
                {savedOcrCount > 0 ? ` (${savedOcrCount})` : ""}
              </span>
            </label>
          </div>

          <span className="font-mono text-xs text-ceashyr-muted whitespace-nowrap">
            {report.reportId}
          </span>
        </section>

        {/* Banner Status Unduh */}
        {downloadBanner && (
          <div
            role="status"
            className="rounded-lg bg-ceashyr-green-soft border border-ceashyr-green/30 text-ceashyr-green px-4 py-3 text-xs md:text-sm font-medium flex flex-wrap items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-2">
              <CheckIcon className="w-4 h-4 shrink-0" />
              <span>
                File <span className="font-mono">{downloadBanner.fileName}</span>{" "}
                diunduh ({downloadBanner.summary}).
              </span>
            </span>
            <button
              type="button"
              onClick={() => setDownloadBanner(null)}
              aria-label="Tutup notifikasi unduh"
              className="text-ceashyr-green hover:opacity-75 p-1"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Banner Error Ekspor */}
        {exportError && (
          <div
            role="alert"
            className="rounded-lg bg-ceashyr-red-soft border border-ceashyr-red/30 text-ceashyr-red px-4 py-3 text-xs font-medium flex items-center gap-2"
          >
            <AlertTriangleIcon className="w-4 h-4 shrink-0" />
            <span>{exportError}</span>
          </div>
        )}

        {/* Banner Periode Nihil */}
        {report.isEmpty && (
          <div
            role="status"
            className="rounded-lg bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink px-4 py-3 text-xs md:text-sm font-medium flex items-center gap-2.5"
          >
            <InfoIcon className="w-4 h-4 shrink-0" />
            <span>
              Belum ada transaksi pada{" "}
              <span className="font-semibold">{report.periodTitle}</span>. Anda
              tetap dapat mengunduh Laporan Nihil (Rp 0) untuk arsip himpunan.
            </span>
          </div>
        )}

        {/* 4 Kartu Metrik Ringkasan */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-4 shadow-ceashyr-card">
            <p className="text-[13px] text-ceashyr-muted">Total pendapatan</p>
            <p className="text-2xl md:text-[28px] font-medium font-mono tabular-nums text-ceashyr-ink mt-1 leading-tight">
              {formatRupiah(report.totalRevenue, true)}
            </p>
            <p className="text-xs text-ceashyr-muted mt-1.5">
              {report.isEmpty
                ? "Belum ada pemasukan"
                : periodType === "weekly"
                  ? `${report.activeDaysCount} hari aktif · ${formatRupiah(
                      report.averagePerActiveDay,
                      true
                    )} / hari`
                  : `Rata-rata ${formatRupiah(
                      report.averagePerTransaction,
                      true
                    )} / nota`}
            </p>
          </div>

          <div className="rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-4 shadow-ceashyr-card">
            <p className="text-[13px] text-ceashyr-muted">Jumlah transaksi</p>
            <p className="text-2xl md:text-[28px] font-medium font-mono tabular-nums text-ceashyr-ink mt-1 leading-tight">
              {report.totalTransactions} Nota
            </p>
            <p className="text-xs text-ceashyr-muted mt-1.5">
              {report.isEmpty
                ? "Tidak ada transaksi tercatat"
                : `Rata-rata ${formatRupiah(
                    report.averagePerTransaction,
                    true
                  )} / nota`}
            </p>
          </div>

          <div className="rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-4 shadow-ceashyr-card">
            <p className="text-[13px] text-ceashyr-muted">Total item terjual</p>
            <p className="text-2xl md:text-[28px] font-medium font-mono tabular-nums text-ceashyr-ink mt-1 leading-tight">
              {report.totalItemsSold} pcs
            </p>
            <p className="text-xs text-ceashyr-muted mt-1.5">
              {report.productRecap.length} jenis produk terjual
            </p>
          </div>

          <div className="rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-4 shadow-ceashyr-card">
            <p className="text-[13px] text-ceashyr-muted">
              {periodType === "weekly" ? "Hari tertinggi" : "Produk terlaris"}
            </p>
            {periodType === "weekly" ? (
              <>
                <p className="text-lg md:text-xl font-medium text-ceashyr-ink mt-1.5 truncate">
                  {report.peakDay ? report.peakDay.fullDateLabel : "—"}
                </p>
                <p className="font-mono tabular-nums text-xs text-ceashyr-muted mt-1.5">
                  {report.peakDay
                    ? `${formatRupiah(report.peakDay.totalAmount, true)} · ${
                        report.peakDay.transactionCount
                      } nota`
                    : "Belum ada data"}
                </p>
              </>
            ) : (
              <>
                <p className="text-lg md:text-xl font-medium text-ceashyr-ink mt-1.5 truncate">
                  {report.topProduct ? report.topProduct.productName : "—"}
                </p>
                <p className="font-mono tabular-nums text-xs text-ceashyr-muted mt-1.5">
                  {report.topProduct
                    ? `${report.topProduct.qtySold} pcs · ${formatRupiah(
                        report.topProduct.subtotal,
                        true
                      )}`
                    : "Belum ada data"}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Grid Utama 2 Kolom (8/4 di desktop agar chart utama lebih dominan) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Kolom Kiri */}
          <section className="lg:col-span-8 rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-medium text-ceashyr-ink">
                {periodType === "weekly"
                  ? "Tren & rekap penjualan mingguan"
                  : `Rincian transaksi harian (${report.totalTransactions} nota)`}
              </h2>

              {periodType === "weekly" && !report.isEmpty ? (
                <div className="inline-flex rounded-lg bg-ceashyr-field border border-ceashyr-border p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setWeeklyTab("daily_recap")}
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
                    onClick={() => setWeeklyTab("transactions")}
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
              <div className="rounded-xl border border-dashed border-ceashyr-border-strong bg-ceashyr-field/50 p-8 md:p-10 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-xl bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink flex items-center justify-center">
                  <FileTextIcon className="w-5 h-5" />
                </div>

                <h3 className="text-base font-medium text-ceashyr-ink">
                  Belum ada transaksi pada periode ini
                </h3>
                <p className="text-xs text-ceashyr-secondary max-w-md mx-auto leading-relaxed">
                  Tidak ditemukan catatan penjualan pada{" "}
                  <span className="font-medium text-ceashyr-ink">
                    {report.periodTitle}
                  </span>
                  . Pilih tanggal lain, lihat periode mingguan, atau unduh
                  Laporan Nihil.
                </p>

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  {hasOutOfRangeActivity && latestActivityDateKey ? (
                    <button
                      type="button"
                      onClick={() => setAnchorDateKey(latestActivityDateKey)}
                      className="h-9 px-4 rounded-lg bg-ceashyr-orange text-white text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
                    >
                      Buka data terakhir (
                      {formatDateShortId(
                        parseLocalDateKey(latestActivityDateKey)
                      )}
                      )
                    </button>
                  ) : (
                    <Link
                      href="/kasir"
                      className="h-9 px-4 rounded-lg bg-ceashyr-orange text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
                    >
                      <span>Buka halaman kasir</span>
                      <ArrowRightIcon className="w-3.5 h-3.5" />
                    </Link>
                  )}

                  {periodType === "daily" ? (
                    <button
                      type="button"
                      onClick={() => handlePeriodTypeChange("weekly")}
                      className="h-9 px-4 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
                    >
                      Lihat periode mingguan
                    </button>
                  ) : (
                    hasOutOfRangeActivity && (
                      <Link
                        href="/kasir"
                        className="h-9 px-4 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-xs font-medium inline-flex items-center hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
                      >
                        Buka kasir
                      </Link>
                    )
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Grafik Batang 7 Hari pada Mode Mingguan */}
                {periodType === "weekly" && (
                  <div className="rounded-xl bg-ceashyr-field/60 border border-ceashyr-border p-4 relative">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-4 top-8 bottom-9 flex flex-col justify-between"
                    >
                      <div className="border-b border-dashed border-ceashyr-border" />
                      <div className="border-b border-dashed border-ceashyr-border" />
                      <div className="border-b border-ceashyr-border" />
                    </div>

                    <div className="relative z-10 grid grid-cols-7 gap-2 h-40 items-end pt-4">
                      {report.dailyBuckets.map((day) => {
                        const heightPx =
                          day.totalAmount > 0
                            ? Math.max(
                                12,
                                Math.round(
                                  (day.totalAmount / maxBucketAmount) * 96
                                )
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
                              className={`w-7 sm:w-8 rounded-t-md rounded-b-sm transition-[background-color] duration-150 ease-ceashyr ${
                                day.totalAmount === 0
                                  ? "bg-ceashyr-border-strong"
                                  : day.isPeak
                                    ? "bg-ceashyr-orange"
                                    : "bg-ceashyr-forest/85"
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
                )}

                {periodType === "weekly" && weeklyTab === "daily_recap" ? (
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
                                <span
                                  className={day.isPeak ? "font-medium" : ""}
                                >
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
                        <tr className="bg-ceashyr-field border-t border-ceashyr-forest font-medium text-ceashyr-ink">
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
                            Kode nota
                          </th>
                          <th className="text-left py-2.5 px-3 font-medium">
                            Waktu
                          </th>
                          <th className="text-left py-2.5 px-3 font-medium">
                            Rincian item
                          </th>
                          <th className="text-right py-2.5 px-3 font-medium">
                            Qty
                          </th>
                          <th className="text-right py-2.5 px-3 font-medium">
                            Total
                          </th>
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
                                <span className="inline-block px-2 py-0.5 rounded-md bg-ceashyr-field border border-ceashyr-border font-mono text-[11px] font-medium text-ceashyr-ink">
                                  {entry.code}
                                </span>
                                {entry.source === "ocr" && (
                                  <span className="ml-1.5 font-mono text-[10px] text-ceashyr-green">
                                    OCR
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-ceashyr-muted">
                                {periodType === "weekly"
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
                            </tr>
                          );
                        })}
                        <tr className="bg-ceashyr-field border-t border-ceashyr-forest font-medium text-ceashyr-ink">
                          <td colSpan={3} className="py-2.5 px-3">
                            Total periode ({report.shortPeriodLabel})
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
                )}
              </>
            )}
          </section>

          {/* Kolom Kanan: Rekap Produk & Metadata Berkas */}
          <aside className="lg:col-span-4 rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-4">
            <h2 className="text-base font-medium text-ceashyr-ink">
              {report.isEmpty ? "Ringkasan laporan nihil" : "Rekap per produk"}
            </h2>

            <div className="rounded-xl bg-ceashyr-forest text-white p-4 shadow-ceashyr-box">
              <p className="text-sm font-medium">
                {report.isEmpty
                  ? "Status periode: Nihil (Rp 0)"
                  : periodType === "weekly"
                    ? `Ringkasan mingguan (${report.weekLabel})`
                    : "Siap dilaporkan ke HIMATEKPAL ITS"}
              </p>
              <p className="font-mono text-[11px] text-ceashyr-forest-sub mt-1 break-all">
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
                      <th className="text-right py-2 px-3 font-medium">
                        Terjual
                      </th>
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
                          {item.qtySold} pcs ×{" "}
                          {formatRupiah(item.unitPrice, true)} ·{" "}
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
                          width: `${Math.min(
                            100,
                            Math.max(3, item.revenueSharePct)
                          )}%`,
                        }}
                        className={`h-full rounded-full ${
                          idx === 0 ? "bg-ceashyr-orange" : "bg-ceashyr-forest"
                        }`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-xl bg-ceashyr-field/60 border border-ceashyr-border px-3.5 py-3 text-xs text-ceashyr-secondary space-y-1">
              <p className="font-medium text-ceashyr-ink">Format ekspor</p>
              <p>PDF A4 resmi berisi ringkasan, tabel produk, nota, dan tanda tangan.</p>
              <p>CSV UTF-8 siap dibuka langsung di Microsoft Excel tanpa koneksi internet.</p>
            </div>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
