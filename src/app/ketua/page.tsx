"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import {
  ArrowRightIcon,
  LockIcon,
  PlusIcon,
} from "@/components/layout/SidebarIcons";
import { ProductCard } from "@/components/ui/ProductCard";
import { SEED_PRODUCTS } from "@/constants/seed-data";
import { formatRupiah } from "@/lib/formatters";
import {
  getOcrReports,
  getProducts,
  getSession,
  getTransactions,
} from "@/lib/storage/repository";
import type { Product, SessionState } from "@/types";

const QUICK_ACTIONS = [
  {
    href: "/produk",
    title: "Tambah & kelola produk",
    desc: "Atur harga jual dan stok awal barang kantin",
  },
  {
    href: "/kasir",
    title: "Catat penjualan kasir",
    desc: "Buka tampilan kasir untuk transaksi langsung",
  },
  {
    href: "/rekap-kertas",
    title: "Rekap kertas OCR",
    desc: "Konversi foto catatan kertas menjadi data digital",
  },
  {
    href: "/laporan",
    title: "Laporan penjualan",
    desc: "Unduh rekap harian & mingguan ke himpunan",
  },
];

/**
 * Halaman Beranda Ketua KWU (US-04).
 */
export default function KetuaDashboardPage() {
  const [session, setSession] = useState<SessionState | null>(null);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [totalSales, setTotalSales] = useState(10500);
  const [trxCount, setTrxCount] = useState(1);
  const [reportCount, setReportCount] = useState(0);

  useEffect(() => {
    setSession(getSession());
    const loadedProducts = getProducts();
    const loadedTrx = getTransactions();
    const loadedReports = getOcrReports();
    setProducts(loadedProducts);
    setTrxCount(loadedTrx.length);
    setTotalSales(loadedTrx.reduce((sum, t) => sum + t.totalAmount, 0));
    setReportCount(loadedReports.length);
  }, []);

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
              Halaman Beranda Ketua KWU hanya tersedia untuk Ketua KWU. Akun
              Pengelola memiliki akses Kasir, Rekap kertas, dan Daftar produk
              (mode lihat).
            </span>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/kasir"
              className="h-9 px-4 rounded-lg bg-ceashyr-orange text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
            >
              <span>Buka halaman kasir</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/produk?mode=pengelola"
              className="h-9 px-4 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-xs font-medium inline-flex items-center gap-1.5 hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
            >
              <span>Lihat daftar produk</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      role="ketua_kwu"
      activeNav="beranda"
      email={session?.email}
      title="Beranda Ketua KWU"
      subtitle="Ringkasan penjualan, katalog barang, dan jalan pintas operasional kantin"
    >
      <div className="space-y-6">
        {/* 4 Kartu Metrik Seragam */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-4 shadow-ceashyr-card">
            <p className="text-[13px] text-ceashyr-muted">Total penjualan</p>
            <p className="text-2xl md:text-[28px] font-medium font-mono tabular-nums text-ceashyr-ink mt-1 leading-tight">
              {formatRupiah(totalSales, true)}
            </p>
            <p className="text-xs text-ceashyr-muted mt-1.5">
              Akumulasi transaksi kasir
            </p>
          </div>

          <div className="rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-4 shadow-ceashyr-card">
            <p className="text-[13px] text-ceashyr-muted">Nota transaksi</p>
            <p className="text-2xl md:text-[28px] font-medium font-mono tabular-nums text-ceashyr-ink mt-1 leading-tight">
              {trxCount} Nota
            </p>
            <p className="text-xs text-ceashyr-muted mt-1.5">
              Tersimpan di perangkat
            </p>
          </div>

          <div className="rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-4 shadow-ceashyr-card">
            <p className="text-[13px] text-ceashyr-muted">Katalog produk</p>
            <p className="text-2xl md:text-[28px] font-medium font-mono tabular-nums text-ceashyr-ink mt-1 leading-tight">
              {products.length} Item
            </p>
            <p className="text-xs text-ceashyr-muted mt-1.5">
              Aktif dijual di kantin
            </p>
          </div>

          <div className="rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-4 shadow-ceashyr-card">
            <p className="text-[13px] text-ceashyr-muted">Rekap kertas OCR</p>
            <p className="text-2xl md:text-[28px] font-medium font-mono tabular-nums text-ceashyr-ink mt-1 leading-tight">
              {reportCount} Laporan
            </p>
            <p className="text-xs text-ceashyr-muted mt-1.5">
              Konversi digital tersimpan
            </p>
          </div>
        </div>

        {/* Kartu Daftar Produk */}
        <section className="rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-medium text-ceashyr-ink">
                Katalog produk kantin
              </h2>
              <p className="text-xs text-ceashyr-muted mt-0.5">
                Menampilkan {products.length} produk terdaftar
              </p>
            </div>
            <Link
              href="/produk?action=tambah"
              className="h-9 px-3.5 rounded-lg bg-ceashyr-orange text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
            >
              <PlusIcon className="w-3.5 h-3.5" />
              <span>Tambah produk</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* Aksi Cepat Ketua KWU */}
        <section className="rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-4">
          <h2 className="text-base font-medium text-ceashyr-ink">Aksi cepat</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {QUICK_ACTIONS.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="rounded-xl bg-ceashyr-field/60 border border-ceashyr-border p-4 flex flex-col justify-between gap-2 hover:border-ceashyr-border-strong hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
              >
                <p className="text-sm font-medium text-ceashyr-ink">
                  {action.title}
                </p>
                <p className="text-xs text-ceashyr-secondary leading-relaxed">
                  {action.desc}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
