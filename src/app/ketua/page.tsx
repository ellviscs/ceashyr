"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { ArrowRightIcon, PlusIcon } from "@/components/layout/SidebarIcons";
import { KpiCard } from "@/components/ui/KpiCard";
import { ProductCard } from "@/components/ui/ProductCard";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { SEED_PRODUCTS } from "@/constants/seed-data";
import { StockAlertBanner } from "@/features/products/components/StockAlertBanner";
import { useLiveSync } from "@/hooks/useLiveSync";
import { useSession } from "@/hooks/useSession";
import { formatRupiah } from "@/lib/formatters";
import { dataProvider } from "@/services";
import type { Product } from "@/types";

const QUICK_ACTIONS = [
  {
    href: "/kasir",
    title: "Catat tutup toko harian",
    desc: "Rekap sisa stok fisik sebelum toko ditutup dan audit penjualan",
  },
  {
    href: "/produk",
    title: "Tambah & kelola produk",
    desc: "Atur harga jual, stok awal, dan batas minimum barang kantin",
  },
  {
    href: "/barang-masuk",
    title: "Catat barang masuk",
    desc: "Catat penerimaan pemasok dan cocokan jumlah di nota",
  },
  {
    href: "/laporan",
    title: "Laporan penjualan",
    desc: "Unduh rekap harian dan mingguan dalam format PDF atau CSV",
  },
];

/**
 * Halaman Beranda terpadu untuk Admin dan Pengelola Kantin KWU.
 */
export default function KetuaDashboardPage() {
  const { role, email } = useSession({ fallbackRole: "ketua_kwu" });
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [totalSales, setTotalSales] = useState(10500);
  const [trxCount, setTrxCount] = useState(1);
  const [incomingCount, setIncomingCount] = useState(0);

  const loadDashboardData = useCallback(async () => {
    const [loadedProducts, loadedTrx, loadedIncoming] = await Promise.all([
      dataProvider.products.list(),
      dataProvider.transactions.list(),
      dataProvider.incomingGoods.list(),
    ]);
    setProducts(loadedProducts);
    setTrxCount(loadedTrx.length);
    setTotalSales(loadedTrx.reduce((sum, t) => sum + t.totalAmount, 0));
    setIncomingCount(loadedIncoming.length);
  }, []);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  useLiveSync({
    scope: "all",
    onSync: loadDashboardData,
  });

  return (
    <AppShell
      role={role}
      activeNav="beranda"
      email={email}
      title="Beranda Kantin"
      subtitle="Ringkasan penjualan, peringatan stok, katalog barang, dan jalan pintas operasional kantin"
    >
      <div className="space-y-6">
        {/* 4 Kartu KPI — satu aksen terakota pada Total penjualan */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <KpiCard
            label="Total penjualan"
            value={formatRupiah(totalSales, true)}
            valueTone="orange"
            valueClassName="text-2xl md:text-[26px]"
          />
          <KpiCard
            label="Nota transaksi"
            value={`${trxCount} Nota`}
            valueTone="ink"
            valueClassName="text-2xl md:text-[26px]"
          />
          <KpiCard
            label="Katalog produk"
            value={`${products.length} Item`}
            valueTone="ink"
            valueClassName="text-2xl md:text-[26px]"
          />
          <KpiCard
            label="Barang masuk"
            value={`${incomingCount} Nota`}
            valueTone="ink"
            valueClassName="text-2xl md:text-[26px]"
          />
        </div>

        {/* Peringatan Stok Minimum */}
        <StockAlertBanner products={products} />

        {/* Layout Asimetris 8:4 — Katalog Produk & Aksi Cepat Vertikal */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <SurfaceCard as="section" className="lg:col-span-8 p-5 md:p-6 space-y-4">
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
                className="h-9 px-3.5 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium inline-flex items-center gap-1.5 hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                <PlusIcon className="w-3.5 h-3.5" />
                <span>Tambah produk</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </SurfaceCard>

          <SurfaceCard as="aside" className="lg:col-span-4 p-5 md:p-6 space-y-3">
            <div>
              <h2 className="text-base font-medium text-ceashyr-ink">
                Aksi cepat
              </h2>
              <p className="text-xs text-ceashyr-muted mt-0.5">
                Pintasan modul operasional harian
              </p>
            </div>

            <div className="divide-y divide-dashed divide-ceashyr-border border-t border-ceashyr-border">
              {QUICK_ACTIONS.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="py-3.5 flex items-start justify-between gap-3 group hover:bg-ceashyr-field/40 -mx-2 px-2 rounded-lg transition-colors duration-150 ease-ceashyr"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-medium text-ceashyr-ink group-hover:text-ceashyr-orange transition-colors duration-150 ease-ceashyr">
                      {action.title}
                    </p>
                    <p className="text-xs text-ceashyr-secondary leading-relaxed">
                      {action.desc}
                    </p>
                  </div>
                  <ArrowRightIcon className="w-4 h-4 text-ceashyr-muted group-hover:text-ceashyr-orange shrink-0 mt-0.5 transition-colors duration-150 ease-ceashyr" />
                </Link>
              ))}
            </div>
          </SurfaceCard>
        </div>
      </div>
    </AppShell>
  );
}
