"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { CheckIcon, InfoIcon } from "@/components/layout/SidebarIcons";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { DownloadActionButtons } from "@/features/reports/components/DownloadActionButtons";
import { EditTransactionModal } from "@/features/reports/components/EditTransactionModal";
import { ReportFilterBar } from "@/features/reports/components/ReportFilterBar";
import { ReportKpiGrid } from "@/features/reports/components/ReportKpiGrid";
import { ReportProductRecapPanel } from "@/features/reports/components/ReportProductRecapPanel";
import { ReportTransactionsTable } from "@/features/reports/components/ReportTransactionsTable";
import { useLiveSync } from "@/hooks/useLiveSync";
import { useSession } from "@/hooks/useSession";
import { formatDateShortId, formatRupiah } from "@/lib/formatters";
import { readProductsCache, readTransactionsCache } from "@/lib/offline-sync";
import { downloadSalesReportCsv } from "@/lib/reports/export-csv";
import { downloadSalesReportPdf } from "@/lib/reports/export-pdf";
import {
  buildSalesReport,
  getLatestActivityDateKey,
  parseLocalDateKey,
  shiftDateKey,
  toLocalDateKey,
} from "@/lib/reports/sales-report";
import { dataProvider } from "@/services";
import type {
  Product,
  ReportPeriodType,
  SalesReportData,
  Transaction,
} from "@/types";

/**
 * Halaman Laporan Penjualan Harian & Mingguan terpadu untuk Admin & Pengelola (US-15).
 */
export default function LaporanPenjualanPage() {
  const [todayKey] = useState<string>(() => toLocalDateKey(new Date()));
  const { session, role, email } = useSession({ fallbackRole: "ketua_kwu" });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);
  const [editSuccessBanner, setEditSuccessBanner] = useState<string | null>(
    null
  );

  const [periodType, setPeriodType] = useState<ReportPeriodType>("daily");
  const [anchorDateKey, setAnchorDateKey] = useState<string>(todayKey);
  const [weeklyTab, setWeeklyTab] = useState<"daily_recap" | "transactions">(
    "daily_recap"
  );

  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [downloadBanner, setDownloadBanner] = useState<{
    fileName: string;
    summary: string;
  } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const loadReportSources = useCallback(async () => {
    const [loadedTrx, loadedProducts] = await Promise.all([
      dataProvider.transactions.list(),
      dataProvider.products.list(),
    ]);
    setTransactions(loadedTrx);
    setProducts(loadedProducts);
  }, []);

  useEffect(() => {
    const cachedTransactions = readTransactionsCache();
    const cachedProducts = readProductsCache();
    if (cachedTransactions.length > 0) setTransactions(cachedTransactions);
    if (cachedProducts.length > 0) setProducts(cachedProducts);
    void loadReportSources();
  }, [loadReportSources]);

  useLiveSync({
    scope: "all",
    onSync: loadReportSources,
  });

  const report: SalesReportData = useMemo(
    () =>
      buildSalesReport({
        periodType,
        anchorDateKey,
        transactions,
        ocrReports: [],
        includeOcrReports: false,
        session,
      }),
    [periodType, anchorDateKey, transactions, session]
  );

  const latestActivityDateKey = useMemo(
    () => getLatestActivityDateKey(transactions, [], false),
    [transactions]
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

  const handleAnchorDateChange = (dateKey: string) => {
    setAnchorDateKey(dateKey);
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

  return (
    <AppShell
      role={role}
      activeNav="laporan"
      email={email}
      title="Laporan penjualan"
      subtitle="Rekap transaksi harian dan mingguan Kantin KWU HIMATEKPAL ITS untuk pelaporan ke himpunan"
      headerRightSlot={
        <DownloadActionButtons
          isEmpty={report.isEmpty}
          isExportingPdf={isExportingPdf}
          onDownloadCsv={handleDownloadCsv}
          onDownloadPdf={handleDownloadPdf}
        />
      }
    >
      <div className="space-y-5">
        <ReportFilterBar
          periodType={periodType}
          anchorDateKey={anchorDateKey}
          todayKey={todayKey}
          isEmpty={report.isEmpty}
          shortPeriodLabel={report.shortPeriodLabel}
          onPeriodTypeChange={handlePeriodTypeChange}
          onShiftPeriod={handleShiftPeriod}
          onAnchorDateChange={handleAnchorDateChange}
        />

        {editSuccessBanner && (
          <StatusBanner
            variant="success"
            onDismiss={() => setEditSuccessBanner(null)}
            dismissLabel="Tutup notifikasi pembaruan histori"
          >
            <div className="flex items-center gap-2">
              <CheckIcon className="w-4 h-4 shrink-0" />
              <span>{editSuccessBanner}</span>
            </div>
          </StatusBanner>
        )}

        {downloadBanner && (
          <StatusBanner
            variant="success"
            onDismiss={() => setDownloadBanner(null)}
            dismissLabel="Tutup notifikasi unduh"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <CheckIcon className="w-4 h-4 shrink-0" />
                <span>
                  File{" "}
                  <strong className="font-mono">
                    {downloadBanner.fileName}
                  </strong>{" "}
                  diunduh ({downloadBanner.summary}).
                </span>
              </div>
              <span className="text-[11px] font-medium">
                Tersimpan di perangkat
              </span>
            </div>
          </StatusBanner>
        )}

        {exportError && (
          <StatusBanner variant="error" className="text-xs">
            {exportError}
          </StatusBanner>
        )}

        {report.isEmpty && (
          <StatusBanner variant="warning">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <InfoIcon className="w-4 h-4 shrink-0" />
                <span>
                  Belum ada transaksi pada <strong>{report.periodTitle}</strong>.
                  Anda tetap dapat mengunduh Laporan Nihil (Rp 0) untuk arsip
                  himpunan.
                </span>
              </div>
              {hasOutOfRangeActivity && latestActivityDateKey && (
                <button
                  type="button"
                  onClick={() => handleAnchorDateChange(latestActivityDateKey)}
                  className="h-8 px-3 rounded-lg bg-ceashyr-cream border border-ceashyr-amber-border text-ceashyr-amber-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr whitespace-nowrap"
                >
                  Lihat data terakhir (
                  {formatDateShortId(parseLocalDateKey(latestActivityDateKey))})
                </button>
              )}
            </div>
          </StatusBanner>
        )}

        <ReportKpiGrid report={report} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <ReportTransactionsTable
            report={report}
            weeklyTab={weeklyTab}
            hasOutOfRangeActivity={hasOutOfRangeActivity}
            latestActivityDateKey={latestActivityDateKey}
            onWeeklyTabChange={setWeeklyTab}
            onSwitchToWeekly={() => handlePeriodTypeChange("weekly")}
            onJumpToDate={handleAnchorDateChange}
            onEditTransaction={(trxId) => {
              const target = transactions.find((t) => t.id === trxId) ?? null;
              setEditingTransaction(target);
            }}
          />

          <ReportProductRecapPanel report={report} />
        </div>
      </div>

      {editingTransaction && (
        <EditTransactionModal
          transaction={editingTransaction}
          products={products}
          onSave={(id, input) => dataProvider.transactions.update(id, input)}
          onSuccess={(result) => {
            setTransactions((prev) =>
              prev.map((t) =>
                t.id === result.transaction.id ? result.transaction : t
              )
            );
            setProducts(result.products);
            setEditingTransaction(null);
            setEditSuccessBanner(
              `Catatan ${result.transaction.code} berhasil diperbarui dan stok produk telah disesuaikan.`
            );
          }}
          onCancel={() => setEditingTransaction(null)}
        />
      )}
    </AppShell>
  );
}
