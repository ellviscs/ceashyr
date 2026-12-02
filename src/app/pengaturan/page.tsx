"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { CheckIcon, SettingsGearIcon } from "@/components/layout/SidebarIcons";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { useAppSettings } from "@/hooks/useAppSettings";
import { useSession } from "@/hooks/useSession";
import { useTheme, type ThemePreference } from "@/hooks/useTheme";
import { formatDateTimeId } from "@/lib/formatters";
import type { SaleRecordingMode } from "@/types";

const THEME_OPTIONS: Array<{
  value: ThemePreference;
  label: string;
  description: string;
  swatchClass: string;
}> = [
  {
    value: "system",
    label: "Ikuti Sistem",
    description: "Menyesuaikan otomatis dengan tema terang atau gelap perangkat.",
    swatchClass: "bg-gradient-to-br from-[#F4F1EC] via-[#E5DFD5] to-[#1E1D1B]",
  },
  {
    value: "light",
    label: "Mode Terang",
    description: "Tampilan kertas hangat dengan kontras terang untuk ruang cerah.",
    swatchClass: "bg-[#F4F1EC] border border-[#DED8CE]",
  },
  {
    value: "dark",
    label: "Mode Gelap",
    description: "Tampilan grafit hangat yang nyaman untuk penggunaan cahaya redup.",
    swatchClass: "bg-[#181715] border border-[#34312C]",
  },
];

const CASHIER_MODES: Array<{
  value: SaleRecordingMode;
  title: string;
  badge: string;
  description: string;
  highlights: string[];
}> = [
  {
    value: "closing_stock",
    title: "Pencatatan per Hari (Tutup Toko)",
    badge: "1× / hari",
    description:
      "Hitung penjualan harian otomatis dari selisih stok sistem dan sisa stok fisik sebelum toko ditutup.",
    highlights: [
      "Modal konfirmasi sebelum tutup toko agar tidak salah klik",
      "Rekap hari ini dan catatan histori tetap bisa diedit",
      "Cocok saat kantin ramai tanpa perlu input tiap pembeli",
    ],
  },
  {
    value: "per_sale",
    title: "Pencatatan per Transaksi (Keranjang)",
    badge: "Per pembeli",
    description:
      "Catat setiap transaksi pembeli satu per satu menggunakan keranjang belanja di halaman Kasir.",
    highlights: [
      "Pilih produk & jumlah langsung di keranjang saat pembeli bayar",
      "Stok produk otomatis berkurang dan nota langsung tercatat",
      "Riwayat setiap transaksi tetap bisa ditinjau & diedit di Laporan",
    ],
  },
];

export default function PengaturanPage() {
  const { role, email } = useSession({ fallbackRole: "pengelola" });
  const { preference, resolvedTheme, setPreference } = useTheme();
  const {
    settings,
    cashierMode,
    isLoading,
    isSaving,
    error,
    updateCashierMode,
  } = useAppSettings();

  const [feedback, setFeedback] = useState<{
    variant: "success" | "warning" | "error";
    message: string;
  } | null>(null);

  const handleSelectCashierMode = async (mode: SaleRecordingMode) => {
    if (isSaving || mode === cashierMode) return;
    setFeedback(null);

    const result = await updateCashierMode(mode);
    if (!result.ok) {
      setFeedback({
        variant: "error",
        message: result.error ?? "Gagal mengubah mode kasir global.",
      });
      return;
    }

    const modeLabel =
      mode === "per_sale"
        ? "Pencatatan per Transaksi (Keranjang)"
        : "Pencatatan per Hari (Tutup Toko)";

    setFeedback({
      variant: result.offlineQueued ? "warning" : "success",
      message: result.offlineQueued
        ? `Mode kasir "${modeLabel}" disimpan di antrean offline dan akan tersinkron ke semua perangkat saat online.`
        : `Mode kasir global berhasil diubah ke "${modeLabel}" untuk seluruh perangkat.`,
    });
  };

  return (
    <AppShell
      role={role}
      activeNav="pengaturan"
      email={email}
      title="Pengaturan"
      subtitle="Atur tampilan aplikasi dan mode pencatatan kasir global untuk seluruh perangkat"
      headerRightSlot={
        <Link
          href="/kasir"
          className="h-9 px-3.5 rounded-lg bg-ceashyr-cream border border-ceashyr-border hover:border-ceashyr-border-strong text-xs font-medium text-ceashyr-ink inline-flex items-center gap-2 transition-colors duration-150 ease-ceashyr"
        >
          <span>Buka Halaman Kasir →</span>
        </Link>
      }
    >
      <div className="max-w-4xl space-y-6">
        {/* Bagian 1: Tampilan (Appearance) */}
        <SurfaceCard as="section" className="p-5 md:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-medium text-ceashyr-ink">
                Tampilan Aplikasi (Appearance)
              </h2>
              <p className="text-xs text-ceashyr-secondary mt-1">
                Pilih mode terang, mode gelap, atau ikuti pengaturan sistem.
                Preferensi tampilan disimpan khusus untuk perangkat ini.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-ceashyr-field border border-ceashyr-border text-ceashyr-secondary">
              Aktif: {resolvedTheme === "dark" ? "Gelap" : "Terang"}
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="Pilih tema tampilan"
            className="grid grid-cols-1 sm:grid-cols-3 gap-3.5"
          >
            {THEME_OPTIONS.map((option) => {
              const isSelected = preference === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setPreference(option.value)}
                  className={`text-left rounded-xl p-4 border transition-all duration-150 ease-ceashyr flex flex-col justify-between gap-3 ${
                    isSelected
                      ? "bg-ceashyr-peach/50 border-ceashyr-orange ring-1 ring-ceashyr-orange/35"
                      : "bg-ceashyr-cream border-ceashyr-border hover:border-ceashyr-border-strong hover:bg-ceashyr-field/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span
                      className={`w-8 h-8 rounded-lg shrink-0 ${option.swatchClass}`}
                    />
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-ceashyr-orange text-ceashyr-on-orange">
                        <CheckIcon className="w-3 h-3" />
                        Aktif
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-ceashyr-ink">
                      {option.label}
                    </p>
                    <p className="text-xs text-ceashyr-secondary mt-1 leading-relaxed">
                      {option.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </SurfaceCard>

        {/* Bagian 2: Mode Kasir Global */}
        <SurfaceCard as="section" className="p-5 md:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <SettingsGearIcon className="w-4 h-4 text-ceashyr-orange" />
                <h2 className="text-base font-medium text-ceashyr-ink">
                  Mode Pencatatan Kasir
                </h2>
              </div>
              <p className="text-xs text-ceashyr-secondary mt-1">
                Menentukan alur halaman <strong>Kasir</strong> yang digunakan
                oleh seluruh pengelola dan admin di semua perangkat.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-ceashyr-green-soft border border-ceashyr-green/25 text-ceashyr-green">
              Global · Semua perangkat
            </span>
          </div>

          {feedback && (
            <StatusBanner
              variant={feedback.variant}
              onDismiss={() => setFeedback(null)}
              dismissLabel="Tutup notifikasi pengaturan"
            >
              {feedback.message}
            </StatusBanner>
          )}

          {error && !feedback && (
            <StatusBanner variant="error">{error}</StatusBanner>
          )}

          <div
            role="radiogroup"
            aria-label="Pilih mode pencatatan kasir global"
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {CASHIER_MODES.map((mode) => {
              const isSelected = cashierMode === mode.value;
              return (
                <button
                  key={mode.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isSaving || isLoading}
                  onClick={() => handleSelectCashierMode(mode.value)}
                  className={`text-left rounded-xl p-5 border transition-all duration-150 ease-ceashyr flex flex-col justify-between gap-4 disabled:opacity-60 ${
                    isSelected
                      ? "bg-ceashyr-peach/45 border-ceashyr-orange ring-1 ring-ceashyr-orange/35"
                      : "bg-ceashyr-cream border-ceashyr-border hover:border-ceashyr-border-strong hover:bg-ceashyr-field/60"
                  }`}
                >
                  <div className="space-y-2.5 w-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-ceashyr-field border border-ceashyr-border text-ceashyr-secondary">
                        {mode.badge}
                      </span>
                      {isSelected ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-ceashyr-orange text-ceashyr-on-orange">
                          <CheckIcon className="w-3.5 h-3.5" />
                          Aktif Global
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-ceashyr-muted">
                          {isSaving ? "Menyimpan..." : "Pilih mode"}
                        </span>
                      )}
                    </div>

                    <h3 className="text-[15px] font-medium text-ceashyr-ink">
                      {mode.title}
                    </h3>
                    <p className="text-xs text-ceashyr-secondary leading-relaxed">
                      {mode.description}
                    </p>
                  </div>

                  <ul className="space-y-1.5 pt-3 border-t border-dashed border-ceashyr-border text-xs text-ceashyr-secondary w-full">
                    {mode.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="text-ceashyr-orange mt-0.5">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-ceashyr-border flex flex-wrap items-center justify-between gap-2 text-xs text-ceashyr-muted">
            <span>
              {settings.updatedAt
                ? `Terakhir diubah ${formatDateTimeId(settings.updatedAt)}${
                    settings.updatedBy ? ` oleh ${settings.updatedBy}` : ""
                  }`
                : "Menggunakan pengaturan bawaan (Pencatatan per Hari)."}
            </span>
            <Link
              href="/kasir"
              className="font-medium text-ceashyr-orange hover:underline"
            >
              Lihat halaman Kasir →
            </Link>
          </div>
        </SurfaceCard>
      </div>
    </AppShell>
  );
}
