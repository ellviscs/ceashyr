"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { PlusIcon } from "@/components/layout/SidebarIcons";
import { KpiCard } from "@/components/ui/KpiCard";
import { ProductCard } from "@/components/ui/ProductCard";
import { RoleRestrictedView } from "@/components/ui/RoleRestrictedView";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { SEED_PRODUCTS } from "@/constants/seed-data";
import { StockAlertBanner } from "@/features/products/components/StockAlertBanner";
import { useSession } from "@/hooks/useSession";
import { formatRupiah } from "@/lib/formatters";
import { dataProvider } from "@/services";
import type { Product } from "@/types";

const QUICK_ACTIONS = [
  {
    href: "/produk",
    title: "Tambah & kelola produk",
    desc: "Atur harga jual, stok awal, dan batas minimum barang kantin",
  },
  {
    href: "/kasir",
    title: "Catat tutup toko harian",
    desc: "Rekap sisa stok fisik sebelum toko ditutup dan audit penjualan",
  },
  {
    href: "/rekap-kertas",
    title: "Rekap kertas OCR",
    desc: "Konversi foto catatan kertas menjadi data digital",
  },
  {
    href: "/laporan",
    title: "Laporan penjualan",
    desc: "Unduh rekap harian dan mingguan dalam format PDF atau CSV",
  },
];

/**
 * Halaman Beranda Ketua KWU (US-04).
 */
export default function KetuaDashboardPage() {
  const { session } = useSession({ fallbackRole: "ketua_kwu" });
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [totalSales, setTotalSales] = useState(10500);
  const [trxCount, setTrxCount] = useState(1);
  const [reportCount, setReportCount] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      dataProvider.products.list(),
      dataProvider.transactions.list(),
      dataProvider.ocr.listReports(),
    ]).then(([loadedProducts, loadedTrx, loadedReports]) => {
      if (!active) return;
      setProducts(loadedProducts);
      setTrxCount(loadedTrx.length);
      setTotalSales(loadedTrx.reduce((sum, t) => sum + t.totalAmount, 0));
      setReportCount(loadedReports.length);
    });
    return () => {
      active = false;
    };
  }, []);

  if (session?.role === "pengelola") {
    return (
      <RoleRestrictedView
        role="pengelola"
        email={session.email}
        activeNav="kasir"
        message="Halaman Beranda Ketua KWU hanya tersedia untuk Ketua KWU. Akun Pengelola memiliki akses Kasir, Rekap kertas, dan Daftar produk (mode lihat)."
        actions={[
          {
            label: "Buka halaman kasir",
            href: "/kasir",
            variant: "primary",
          },
          {
            label: "Lihat daftar produk (mode pengelola)",
            href: "/produk?mode=pengelola",
            variant: "secondary",
          },
        ]}
      />
    );
  }

  return (
    <AppShell
      role="ketua_kwu"
      activeNav="beranda"
      email={session?.email}
      title="Beranda Ketua KWU"
      subtitle="Ringkasan penjualan, peringatan stok, katalog barang, dan jalan pintas operasional kantin"
    >
      <div className="space-y-6">
        {/* 4 Kartu KPI */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <KpiCard
            label="Total penjualan"
            value={formatRupiah(totalSales, true)}
            valueClassName="text-2xl md:text-[26px]"
          />
          <KpiCard
            label="Nota transaksi"
            value={`${trxCount} Nota`}
            valueTone="orange"
            valueClassName="text-2xl md:text-[26px]"
          />
          <KpiCard
            label="Katalog produk"
            value={`${products.length} Item`}
            valueTone="green"
            valueClassName="text-2xl md:text-[26px]"
          />
          <KpiCard
            label="Rekap kertas"
            value={`${reportCount} Laporan`}
            valueClassName="text-2xl md:text-[26px]"
          />
        </div>

        {/* Peringatan Stok Minimum */}
        <StockAlertBanner products={products} />

        {/* Kartu Daftar Produk 3 Kolom */}
        <SurfaceCard as="section" className="p-5 md:p-6 space-y-4">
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
        </SurfaceCard>

        {/* Aksi Cepat Ketua KWU */}
        <SurfaceCard as="section" className="p-5 md:p-6 space-y-4">
          <h2 className="text-base font-medium text-ceashyr-ink">Aksi cepat</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {QUICK_ACTIONS.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="rounded-lg bg-ceashyr-field/70 border border-ceashyr-border p-4 flex flex-col justify-between gap-2 hover:border-ceashyr-border-strong hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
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
        </SurfaceCard>
      </div>
    </AppShell>
  );
}
