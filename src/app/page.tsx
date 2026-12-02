"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRightIcon,
  CeashyrBrandMark,
  CheckIcon,
} from "@/components/layout/SidebarIcons";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { SEED_PRODUCTS } from "@/constants/seed-data";
import { formatRupiah } from "@/lib/formatters";
import { dataProvider } from "@/services";

const FEATURED_MODULES = [
  {
    role: "Admin & Pengelola",
    title: "Kasir — Tutup Toko & Sisa Stok",
    href: "/kasir",
    desc: "Input sisa stok fisik harian (Stok Memori − Sisa Stok), hitung penjualan otomatis, dan simpan rekap sekali sebelum toko ditutup.",
  },
  {
    role: "Admin & Pengelola",
    title: "Laporan penjualan",
    href: "/laporan",
    desc: "Rekap transaksi harian maupun mingguan beserta grafik tren puncak dan unduh langsung sebagai PDF resmi atau CSV Excel.",
  },
];

const SECONDARY_MODULES = [
  {
    role: "Admin & Pengelola",
    title: "Beranda operasional",
    href: "/ketua",
    desc: "Ringkasan penjualan, total nota, dan peringatan stok minimum dalam satu layar.",
  },
  {
    role: "Admin & Pengelola",
    title: "Daftar & kelola produk",
    href: "/produk",
    desc: "Atur katalog, harga jual, stok barang, dan batas minimum stok produk kantin.",
  },
  {
    role: "Admin & Pengelola",
    title: "Barang masuk & pencocokan nota",
    href: "/barang-masuk",
    desc: "Catat penerimaan pemasok, lihat selisih nota versus barang fisik, dan perbarui stok otomatis.",
  },
  {
    role: "Admin & Pengelola",
    title: "Rekap kertas OCR",
    href: "/rekap-kertas",
    desc: "Ubah foto catatan penjualan kertas menjadi data digital dan antrekan saat offline.",
  },
];

const PREVIEW_LEDGER = [
  { product: SEED_PRODUCTS[0], sold: 2, remaining: 13 },
  { product: SEED_PRODUCTS[1], sold: 1, remaining: 9 },
  { product: SEED_PRODUCTS[2], sold: 0, remaining: 20 },
];

/**
 * Halaman utama Ceashyr — pintu masuk operasional & pratinjau buku kas kantin.
 */
export default function HomePage() {
  const router = useRouter();
  const [resetNotice, setResetNotice] = useState(false);

  const handleReset = async () => {
    const session = await dataProvider.auth.getSession();
    if (!session) {
      router.push("/login");
      return;
    }
    await dataProvider.resetToSeed();
    setResetNotice(true);
    setTimeout(() => setResetNotice(false), 3000);
  };

  return (
    <div className="min-h-screen bg-ceashyr-mint text-ceashyr-ink flex flex-col">
      {/* Navigasi atas tenang */}
      <header className="border-b border-ceashyr-border bg-ceashyr-mint/90">
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <CeashyrBrandMark className="w-7 h-7 shrink-0" />
            <span className="text-base font-medium text-ceashyr-ink">
              Ceashyr
            </span>
            <span className="hidden sm:inline text-xs text-ceashyr-muted pl-2.5 border-l border-ceashyr-border truncate">
              Kantin KWU HIMATEKPAL ITS
            </span>
          </div>

          <div className="flex items-center gap-3 md:gap-4">
            <ThemeToggle variant="compact" />
            <Link
              href="/login"
              className="text-sm font-medium text-ceashyr-secondary hover:text-ceashyr-ink transition-colors duration-150 ease-ceashyr"
            >
              Masuk
            </Link>
            <Link
              href="/kasir"
              className="h-9 px-4 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-sm font-medium inline-flex items-center gap-1.5 hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
            >
              <span>Buka kasir</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-[1280px] w-full mx-auto px-4 md:px-8 flex-1 animate-ceashyr-enter">
        {/* Hero Split Asimetris */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center py-12 md:py-20">
          <div className="lg:col-span-5 space-y-5">
            <h1 className="text-4xl md:text-[50px] font-medium text-ceashyr-ink tracking-[-0.03em] leading-[1.05]">
              Kasir, stok, dan laporan kantin dalam satu meja
            </h1>

            <p className="text-base md:text-lg text-ceashyr-secondary leading-relaxed max-w-[34rem]">
              Catat penjualan harian dengan database tersinkron antar perangkat,
              pindai catatan kertas saat antre ramai, dan unduh rekap siap serah
              untuk himpunan.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/login"
                className="h-11 px-5 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-sm font-medium inline-flex items-center gap-2 hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                <span>Masuk ke aplikasi</span>
                <ArrowRightIcon className="w-4 h-4" />
              </Link>
              <Link
                href="/laporan"
                className="h-11 px-4 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-sm font-medium inline-flex items-center hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
              >
                Lihat laporan
              </Link>
            </div>

            <p className="text-xs text-ceashyr-muted leading-relaxed pt-1">
              Akses penuh Admin &amp; Pengelola dilindungi sesi{" "}
              <span className="font-mono text-ceashyr-secondary">HttpOnly</span>{" "}
              dengan sinkronisasi otomatis ke semua perangkat terhubung.
            </p>
          </div>

          {/* Pratinjau Meja Kasir & Struk Tutup Toko */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl bg-ceashyr-cream border border-ceashyr-border shadow-ceashyr-float overflow-hidden">
              <div className="px-5 py-4 bg-ceashyr-sidebar border-b border-ceashyr-border flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-ceashyr-ink">
                    Meja Kasir &amp; Buku Stok Harian
                  </p>
                  <p className="text-xs text-ceashyr-muted mt-0.5">
                    Selisih stok fisik dihitung otomatis saat tutup toko
                  </p>
                </div>
                <span className="font-mono text-xs text-ceashyr-secondary bg-ceashyr-cream border border-ceashyr-border px-2.5 py-1 rounded-md">
                  TRX-0001
                </span>
              </div>

              <div className="p-5 space-y-3">
                {PREVIEW_LEDGER.map(({ product, sold, remaining }) => {
                  const subtotal = sold * product.price;
                  const isActive = sold > 0;
                  return (
                    <div
                      key={product.id}
                      className={`relative overflow-hidden rounded-xl border p-3.5 pl-4 flex flex-wrap items-center justify-between gap-3 ${
                        isActive
                          ? "bg-ceashyr-field/70 border-ceashyr-border-strong before:content-[''] before:absolute before:left-0 before:top-2.5 before:bottom-2.5 before:w-[3px] before:rounded-r-full before:bg-ceashyr-orange"
                          : "bg-ceashyr-cream border-ceashyr-border"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ceashyr-ink">
                          {product.name}
                        </p>
                        <p className="font-mono tabular-nums text-xs text-ceashyr-muted mt-0.5">
                          Stok {product.stock} → Sisa {remaining} ·{" "}
                          {formatRupiah(product.price, true)}
                        </p>
                      </div>

                      <div className="text-right font-mono tabular-nums">
                        <p className="text-xs text-ceashyr-secondary">
                          {sold} pcs terjual
                        </p>
                        <p
                          className={`text-sm font-medium mt-0.5 ${
                            isActive ? "text-ceashyr-orange" : "text-ceashyr-muted"
                          }`}
                        >
                          {formatRupiah(subtotal, true)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-5 py-4 bg-ceashyr-field/60 border-t border-dashed border-ceashyr-border-strong flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-ceashyr-secondary">
                  Air Mineral 600 ml (2) · Bang-Bang (1)
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-xs text-ceashyr-muted">Total tutup toko</span>
                  <span className="font-mono tabular-nums text-base font-medium text-ceashyr-orange">
                    Rp 10.500
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Indeks Modul Aplikasi Asimetris (2 Unggulan + 3 Operasional) */}
        <section className="py-12 border-t border-ceashyr-border space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-medium text-ceashyr-ink">
              Seluruh modul terpadu Admin &amp; Pengelola
            </h2>
            <Link
              href="/produk"
              className="text-xs font-medium text-ceashyr-secondary hover:text-ceashyr-ink underline underline-offset-4 transition-colors duration-150 ease-ceashyr"
            >
              Kelola katalog produk
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FEATURED_MODULES.map((mod) => (
              <Link
                key={mod.href}
                href={mod.href}
                className="rounded-xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card flex flex-col justify-between gap-4 hover:border-ceashyr-border-strong transition-colors duration-150 ease-ceashyr"
              >
                <div className="space-y-2">
                  <p className="text-xs text-ceashyr-muted">{mod.role}</p>
                  <h3 className="text-base font-medium text-ceashyr-ink">
                    {mod.title}
                  </h3>
                  <p className="text-sm text-ceashyr-secondary leading-relaxed">
                    {mod.desc}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-dashed border-ceashyr-border text-xs font-medium text-ceashyr-ink">
                  <span className="font-mono text-ceashyr-muted">{mod.href}</span>
                  <span className="inline-flex items-center gap-1 text-ceashyr-orange">
                    <span>Buka</span>
                    <ArrowRightIcon className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SECONDARY_MODULES.map((mod) => (
              <Link
                key={mod.href}
                href={mod.href}
                className="rounded-xl bg-ceashyr-cream border border-ceashyr-border p-5 shadow-ceashyr-card flex flex-col justify-between gap-4 hover:border-ceashyr-border-strong transition-colors duration-150 ease-ceashyr"
              >
                <div className="space-y-2">
                  <p className="text-xs text-ceashyr-muted">{mod.role}</p>
                  <h3 className="text-base font-medium text-ceashyr-ink">
                    {mod.title}
                  </h3>
                  <p className="text-xs text-ceashyr-secondary leading-relaxed">
                    {mod.desc}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-dashed border-ceashyr-border text-xs font-medium text-ceashyr-ink">
                  <span className="font-mono text-ceashyr-muted">{mod.href}</span>
                  <span className="inline-flex items-center gap-1 text-ceashyr-orange">
                    <span>Buka</span>
                    <ArrowRightIcon className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-ceashyr-border bg-ceashyr-sidebar/60">
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-ceashyr-muted">
            Ceashyr · Kantin KWU HIMATEKPAL ITS
          </p>

          <div className="flex flex-wrap items-center gap-3">
            {resetNotice && (
              <span
                role="status"
                className="rounded-lg bg-ceashyr-green-soft border border-ceashyr-green/30 text-ceashyr-green px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5"
              >
                <CheckIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Database dikembalikan ke data awal</span>
              </span>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="h-8 px-3 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-secondary hover:text-ceashyr-ink hover:bg-ceashyr-field text-xs font-medium transition-colors duration-150 ease-ceashyr"
            >
              Reset data operasional
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
