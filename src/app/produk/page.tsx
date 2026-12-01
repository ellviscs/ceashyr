"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import {
  ArrowLeftIcon,
  CheckIcon,
  LockIcon,
} from "@/components/layout/SidebarIcons";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { SEED_PRODUCTS } from "@/constants/seed-data";
import { EditProductModal } from "@/features/products/components/EditProductModal";
import { ProductCatalogSection } from "@/features/products/components/ProductCatalogSection";
import { ProductDetailPanel } from "@/features/products/components/ProductDetailPanel";
import { ProductForm } from "@/features/products/components/ProductForm";
import {
  type ProductCatalogLayout,
  ProductToolbar,
} from "@/features/products/components/ProductToolbar";
import { StockAlertBanner } from "@/features/products/components/StockAlertBanner";
import {
  getStockAlertSummary,
  matchesCategoryFilter,
} from "@/features/products/stock-status";
import { useSession } from "@/hooks/useSession";
import { dataProvider } from "@/services";
import type {
  AddProductResult,
  Product,
  ProductCategoryFilter,
  UpdateProductResult,
  UserRole,
} from "@/types";

/**
 * Konten Halaman Kelola & Tambah Produk (US-01, US-02, US-09).
 */
function ProdukContent() {
  const searchParams = useSearchParams();
  const detailRef = useRef<HTMLDivElement | null>(null);

  const modeParam = searchParams.get("mode");
  const actionParam = searchParams.get("action");
  const [manualRole, setManualRole] = useState<UserRole | undefined>(undefined);

  const { role, email, switchRole } = useSession({
    fallbackRole: "ketua_kwu",
    overrideRole:
      manualRole ?? (modeParam === "pengelola" ? "pengelola" : undefined),
  });

  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "form">("list");

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] =
    useState<ProductCategoryFilter>("all");
  const [layout, setLayout] = useState<ProductCatalogLayout>("grid");
  const [isEditMode, setIsEditMode] = useState(false);

  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [recentlyAdded, setRecentlyAdded] = useState(false);

  useEffect(() => {
    setManualRole(undefined);
  }, [modeParam]);

  useEffect(() => {
    let active = true;
    dataProvider.products.list().then((loaded) => {
      if (active) setProducts(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (actionParam === "tambah" && role === "ketua_kwu") {
      setViewMode("form");
    }
  }, [actionParam, role]);

  const isPengelola = role === "pengelola";

  const alertSummary = useMemo(
    () => getStockAlertSummary(products),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (!matchesCategoryFilter(product, categoryFilter)) return false;
      if (!query) return true;
      const nameMatch = product.name.toLowerCase().includes(query);
      const catMatch = (product.category || "").toLowerCase().includes(query);
      return nameMatch || catMatch;
    });
  }, [products, searchQuery, categoryFilter]);

  const handleSwitchRole = async (nextRole: UserRole) => {
    await switchRole(nextRole);
    setManualRole(nextRole);
    if (nextRole === "pengelola") {
      setViewMode("list");
      setIsEditMode(false);
      setEditingProduct(null);
    }
  };

  const openForm = () => {
    if (isPengelola) return;
    setSelectedProduct(null);
    setEditingProduct(null);
    setSuccessBanner(null);
    setViewMode("form");
  };

  const closeForm = () => {
    setViewMode("list");
  };

  const handleSelectProduct = (prod: Product) => {
    if (selectedProduct?.id === prod.id) {
      setSelectedProduct(null);
      return;
    }
    setSelectedProduct(prod);
    setTimeout(() => {
      detailRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }, 50);
  };

  const handleOpenEdit = (prod: Product) => {
    if (isPengelola) return;
    setSuccessBanner(null);
    setEditingProduct(prod);
  };

  const handleProductCreated = (
    res: Extract<AddProductResult, { ok: true }>
  ) => {
    setProducts(res.products);
    setSelectedProduct(null);
    setViewMode("list");
    setRecentlyAdded(true);
    setSuccessBanner(
      `Produk "${res.product.name}" tersimpan dan ditampilkan di daftar produk.`
    );
  };

  const handleProductUpdated = (
    res: Extract<UpdateProductResult, { ok: true }>
  ) => {
    setProducts(res.products);
    setEditingProduct(null);
    if (selectedProduct?.id === res.product.id) {
      setSelectedProduct(res.product);
    }
    setSuccessBanner(
      `Produk "${res.product.name}" diperbarui. Perubahan harga berlaku untuk transaksi berikutnya.`
    );
  };

  return (
    <AppShell
      role={role}
      activeNav="produk"
      email={email}
      title={
        viewMode === "form"
          ? "Tambah produk baru"
          : isPengelola
            ? "Daftar produk kantin"
            : "Kelola & tambah produk"
      }
      subtitle={
        viewMode === "form"
          ? "Lengkapi nama barang, harga jual, dan stok awal"
          : isPengelola
            ? "Mode lihat stok dan harga produk kantin"
            : "Kelola katalog produk, harga jual, dan batas stok minimum"
      }
      onSwitchRole={handleSwitchRole}
      headerRightSlot={
        viewMode === "form" ? (
          <button
            type="button"
            onClick={closeForm}
            className="h-9 px-3.5 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr inline-flex items-center gap-1.5"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            <span>Kembali ke daftar</span>
          </button>
        ) : isPengelola ? (
          <span className="h-9 px-3 rounded-lg bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink text-xs font-medium inline-flex items-center gap-1.5">
            <LockIcon className="w-3.5 h-3.5" />
            <span>Mode pengelola (lihat saja)</span>
          </span>
        ) : undefined
      }
    >
      {viewMode === "form" && !isPengelola ? (
        <ProductForm
          onCreateProduct={(input) => dataProvider.products.create(input)}
          onSuccess={handleProductCreated}
          onCancel={closeForm}
        />
      ) : (
        <div className="space-y-4">
          {isPengelola && (
            <StatusBanner variant="warning">
              <div className="flex items-center gap-2">
                <LockIcon className="w-4 h-4 shrink-0" />
                <span>
                  Mode Pengelola hanya dapat melihat daftar dan detail produk.
                  Pengubahan dan penambahan produk dilakukan oleh Ketua KWU.
                </span>
              </div>
            </StatusBanner>
          )}

          {successBanner && !isPengelola && (
            <StatusBanner
              variant="success"
              onDismiss={() => setSuccessBanner(null)}
            >
              <div className="flex items-center gap-2">
                <CheckIcon className="w-4 h-4 shrink-0" />
                <span>{successBanner}</span>
              </div>
            </StatusBanner>
          )}

          <ProductToolbar
            searchQuery={searchQuery}
            categoryFilter={categoryFilter}
            layout={layout}
            isEditMode={isEditMode}
            isPengelola={isPengelola}
            alertCount={alertSummary.allAlerts.length}
            onSearchChange={setSearchQuery}
            onCategoryChange={setCategoryFilter}
            onLayoutChange={setLayout}
            onToggleEditMode={() => setIsEditMode((prev) => !prev)}
            onAddProduct={openForm}
          />

          <StockAlertBanner
            products={products}
            onFilterLowStock={() => setCategoryFilter("low_stock")}
            onSelectProduct={
              isPengelola ? handleSelectProduct : handleOpenEdit
            }
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div
              className={selectedProduct ? "lg:col-span-8" : "lg:col-span-12"}
            >
              <ProductCatalogSection
                products={filteredProducts}
                totalCatalogCount={products.length}
                selectedProductId={selectedProduct?.id}
                layout={layout}
                isEditMode={isEditMode}
                isPengelola={isPengelola}
                recentlyAdded={recentlyAdded}
                onSelectProduct={handleSelectProduct}
                onEditProduct={handleOpenEdit}
              />
            </div>

            {selectedProduct && (
              <div ref={detailRef} className="lg:col-span-4">
                <ProductDetailPanel
                  product={selectedProduct}
                  isPengelola={isPengelola}
                  onClose={() => setSelectedProduct(null)}
                  onEdit={handleOpenEdit}
                  onAddNew={openForm}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {editingProduct && !isPengelola && (
        <EditProductModal
          product={editingProduct}
          onSave={(id, input) => dataProvider.products.update(id, input)}
          onSuccess={handleProductUpdated}
          onCancel={() => setEditingProduct(null)}
        />
      )}
    </AppShell>
  );
}

export default function ProdukPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-ceashyr-mint flex items-center justify-center text-sm text-ceashyr-muted">
          Memuat halaman produk...
        </div>
      }
    >
      <ProdukContent />
    </Suspense>
  );
}
