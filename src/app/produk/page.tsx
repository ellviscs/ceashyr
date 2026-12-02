"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { ArrowLeftIcon, CheckIcon } from "@/components/layout/SidebarIcons";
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
import { useLiveSync } from "@/hooks/useLiveSync";
import { useSession } from "@/hooks/useSession";
import { dataProvider } from "@/services";
import type {
  AddProductResult,
  DeleteProductResult,
  Product,
  ProductCategoryFilter,
  UpdateProductResult,
} from "@/types";

/**
 * Konten Halaman Kelola & Tambah Produk terpadu untuk Admin dan Pengelola (US-01, US-02, US-09).
 */
function ProdukContent() {
  const searchParams = useSearchParams();
  const actionParam = searchParams.get("action");

  const { role, email } = useSession({ fallbackRole: "ketua_kwu" });

  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [confirmDeleteOnOpen, setConfirmDeleteOnOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "form">("list");

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] =
    useState<ProductCategoryFilter>("all");
  const [layout, setLayout] = useState<ProductCatalogLayout>("grid");
  const [isEditMode, setIsEditMode] = useState(false);

  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [recentlyAdded, setRecentlyAdded] = useState(false);

  const loadProducts = useCallback(async () => {
    const loaded = await dataProvider.products.list();
    setProducts(loaded);
    setSelectedProduct((prev) =>
      prev ? loaded.find((p) => p.id === prev.id) ?? null : null
    );
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  useLiveSync({
    scope: "all",
    onSync: loadProducts,
  });

  useEffect(() => {
    if (actionParam === "tambah") {
      setViewMode("form");
    }
  }, [actionParam]);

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
      const consignorMatch = (product.consignorName || "")
        .toLowerCase()
        .includes(query);
      return nameMatch || catMatch || consignorMatch;
    });
  }, [products, searchQuery, categoryFilter]);

  const openForm = () => {
    setSelectedProduct(null);
    setEditingProduct(null);
    setSuccessBanner(null);
    setViewMode("form");
  };

  const closeForm = () => {
    setViewMode("list");
  };

  const handleSelectProduct = (prod: Product) => {
    setConfirmDeleteOnOpen(false);
    if (selectedProduct?.id === prod.id) {
      setSelectedProduct(null);
      return;
    }
    setSelectedProduct(prod);
  };

  const handleRequestDeleteProduct = (prod: Product) => {
    setEditingProduct(null);
    setConfirmDeleteOnOpen(true);
    setSelectedProduct(prod);
  };

  const handleOpenEdit = (prod: Product) => {
    setSuccessBanner(null);
    setConfirmDeleteOnOpen(false);
    setSelectedProduct(null);
    setEditingProduct(prod);
  };

  const handleProductDeleted = (
    res: Extract<DeleteProductResult, { ok: true }>,
    productName: string
  ) => {
    setProducts(res.products);
    setSelectedProduct(null);
    setConfirmDeleteOnOpen(false);
    setEditingProduct(null);
    setSuccessBanner(`Produk "${productName}" berhasil dihapus.`);
  };

  const handleProductCreated = (
    res: Extract<AddProductResult, { ok: true }>
  ) => {
    setProducts(res.products);
    setSelectedProduct(null);
    setViewMode("list");
    setRecentlyAdded(true);
    setSuccessBanner(
      `Produk "${res.product.name}" berhasil disimpan.`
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
      title={viewMode === "form" ? "Tambah produk baru" : "Kelola & tambah produk"}
      subtitle={
        viewMode === "form"
          ? "Lengkapi nama barang, harga jual, dan stok awal"
          : "Kelola katalog produk, harga jual, dan batas stok minimum"
      }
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
        ) : undefined
      }
    >
      {viewMode === "form" ? (
        <ProductForm
          onCreateProduct={(input) => dataProvider.products.create(input)}
          onSuccess={handleProductCreated}
          onCancel={closeForm}
        />
      ) : (
        <div className="space-y-4">
          {successBanner && (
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
            isPengelola={false}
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
            onSelectProduct={handleOpenEdit}
          />

          <ProductCatalogSection
            products={filteredProducts}
            totalCatalogCount={products.length}
            selectedProductId={selectedProduct?.id}
            layout={layout}
            isEditMode={isEditMode}
            isPengelola={false}
            recentlyAdded={recentlyAdded}
            onSelectProduct={handleSelectProduct}
            onEditProduct={handleOpenEdit}
            onRequestDeleteProduct={handleRequestDeleteProduct}
          />
        </div>
      )}

      {selectedProduct && (
        <ProductDetailPanel
          product={selectedProduct}
          isPengelola={false}
          initialConfirmDelete={confirmDeleteOnOpen}
          onClose={() => {
            setSelectedProduct(null);
            setConfirmDeleteOnOpen(false);
          }}
          onEdit={handleOpenEdit}
          onDelete={(prod) => dataProvider.products.remove(prod.id)}
          onDeleted={handleProductDeleted}
        />
      )}

      {editingProduct && (
        <EditProductModal
          product={editingProduct}
          onSave={(id, input) => dataProvider.products.update(id, input)}
          onSuccess={handleProductUpdated}
          onDelete={(id) => dataProvider.products.remove(id)}
          onDeleted={handleProductDeleted}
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
