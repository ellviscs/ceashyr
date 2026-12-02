"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRightIcon,
  CeashyrBrandMark,
  CheckIcon,
} from "@/components/layout/SidebarIcons";
import { ProductCard } from "@/components/ui/ProductCard";
import { SEED_PRODUCTS } from "@/constants/seed-data";
import { dataProvider } from "@/services";

const MODULES = [
  {
    role: "Admin & Pengelola",
    title: "Beranda operasional",
    href: "/ketua",
    desc: "Ringkasan penjualan, total nota, peringatan stok minimum, dan akses cepat seluruh fitur.",
  },
  {
    role: "Admin & Pengelola",
    title: "Daftar & kelola produk",
    href: "/produk",
    desc: "Atur katalog, harga jual, stok barang, dan batas minimum stok produk kantin.",
  },
  {
    role: "Admin & Pengelola",
    title: "Kasir — Tutup Toko & Sisa Stok",
    href: "/kasir",
    desc: "Input sisa stok fisik harian (Stok Memori − Sisa Stok), hitung penjualan otomatis, dan simpan rekap sekali sebelum toko ditutup.",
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
  {
    role: "Admin & Pengelola",
    title: "Laporan penjualan",
    href: "/laporan",
    desc: "Rekap harian maupun mingguan dan unduh langsung sebagai PDF resmi atau CSV Excel.",
  },
];

/**
 * Halaman utama Ceashyr — pintu masuk operasional & ringkasan modul kantin.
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
          <div className="flex items-center gap-2.5">
            <CeashyrBrandMark className="w-7 h-7 shrink-0" />
            <span className="text-base font-medium text-ceashyr-ink">
              Ceashyr
            </span>
            <span className="hidden sm:inline text-xs text-ceashyr-muted pl-2 border-l border-ceashyr-border">
              Kantin KWU HIMATEKPAL ITS
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="text-sm font-medium text-ceashyr-secondary hover:text-ceashyr-ink transition-colors duration-150 ease-ceashyr"
            >
              Masuk
            </Link>
            <Link
              href="/kasir"
              className="h-9 px-4 rounded-lg bg-ceashyr-orange text-white text-sm font-medium inline-flex items-center gap-1.5 hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
            >
              <span>Buka kasir</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-[1280px] w-full mx-auto px-4 md:px-8 flex-1 animate-ceashyr-enter">
        {/* Hero Split Asimetris */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center py-10 md:py-16">
          <div className="lg:col-span-5 space-y-5">
            <h1 className="text-3xl md:text-[42px] font-medium text-ceashyr-ink tracking-[-0.02em] leading-[1.08]">
              Kasir, stok, dan laporan kantin dalam satu meja
            </h1>

            <p className="text-base text-ceashyr-secondary leading-relaxed max-w-[34rem]">
              Catat penjualan harian dengan database tersinkron antar perangkat,
              pindai catatan kertas saat antre ramai, dan unduh rekap siap serah
              untuk himpunan.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/login"
                className="h-11 px-5 rounded-lg bg-ceashyr-orange text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                <span>Masuk ke aplikasi</span>
                <ArrowRightIcon className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={handleReset}
                className="h-11 px-4 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-sm font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
              >
                Reset data operasional
              </button>
            </div>

            {resetNotice && (
              <div
                role="status"
                className="rounded-lg bg-ceashyr-green-soft border border-ceashyr-green/30 text-ceashyr-green px-3.5 py-2.5 text-xs font-medium inline-flex items-center gap-2"
              >
                <CheckIcon className="w-4 h-4 shrink-0" />
                <span>
                  Database dikembalikan ke 3 produk kantin dan transaksi awal.
                </span>
              </div>
            )}

            <p className="text-xs text-ceashyr-muted leading-relaxed pt-1">
              Akses penuh Admin &amp; Pengelola dilindungi sesi{" "}
              <span className="font-mono text-ceashyr-secondary">HttpOnly</span>{" "}
              dengan sinkronisasi otomatis ke semua perangkat terhubung.
            </p>
          </div>

          {/* Pratinjau Produk & Nota Asli dalam Kode */}
          <div className="lg:col-span-7">
            <div className="rounded-xl bg-ceashyr-cream border border-ceashyr-border shadow-ceashyr-float p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-ceashyr-border">
                <div>
                  <p className="text-sm font-medium text-ceashyr-ink">
                    Etalase Kantin KWU
                  </p>
                  <p className="text-xs text-ceashyr-muted">
                    Tiga item aktif dengan stok sinkron otomatis
                  </p>
                </div>
                <span className="font-mono text-xs text-ceashyr-secondary bg-ceashyr-field border border-ceashyr-border px-2.5 py-1 rounded-md">
                  TRX-0000
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {SEED_PRODUCTS.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              <div className="rounded-xl bg-ceashyr-field border border-ceashyr-border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-ceashyr-secondary">
                  Contoh rekap: Air Mineral 600 ml (2), Bang-Bang (1)
                </span>
                <span className="font-mono tabular-nums font-medium text-ceashyr-ink">
                  Total Rp 10.500
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Indeks Modul Aplikasi */}
        <section className="py-10 border-t border-ceashyr-border space-y-5">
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {MODULES.map((mod) => (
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

                <div className="flex items-center justify-between pt-3 border-t border-ceashyr-border text-xs font-medium text-ceashyr-ink">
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
    </div>
  );
}
