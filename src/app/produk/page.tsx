"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckIcon,
  CloseIcon,
  LockIcon,
  PlusIcon,
} from "@/components/layout/SidebarIcons";
import { ProductCard } from "@/components/ui/ProductCard";
import { SEED_PRODUCTS } from "@/constants/seed-data";
import { formatRupiah } from "@/lib/formatters";
import {
  addProduct,
  getProducts,
  getSession,
  switchRole,
} from "@/lib/storage/repository";
import { validateProductForm } from "@/lib/validators";
import type { Product, ProductFormErrors, UserRole } from "@/types";

/**
 * Halaman Kelola & Tambah Produk (US-01).
 */
function ProdukContent() {
  const searchParams = useSearchParams();
  const detailRef = useRef<HTMLDivElement | null>(null);

  const [role, setRole] = useState<UserRole>("ketua_kwu");
  const [email, setEmail] = useState<string | undefined>(undefined);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "form">("list");

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [formErrors, setFormErrors] = useState<ProductFormErrors>({});
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [recentlyAdded, setRecentlyAdded] = useState(false);

  useEffect(() => {
    const modeParam = searchParams.get("mode");
    const actionParam = searchParams.get("action");
    const session = getSession();

    const resolvedRole: UserRole =
      modeParam === "pengelola"
        ? "pengelola"
        : session?.role ?? "ketua_kwu";

    setRole(resolvedRole);
    setEmail(resolvedRole === session?.role ? session.email : undefined);
    setProducts(getProducts());

    if (actionParam === "tambah" && resolvedRole === "ketua_kwu") {
      setViewMode("form");
    }
  }, [searchParams]);

  const isPengelola = role === "pengelola";

  const handleSwitchRole = (nextRole: UserRole) => {
    const updatedSession = switchRole(nextRole);
    setRole(nextRole);
    setEmail(updatedSession.email);
    if (nextRole === "pengelola" && viewMode === "form") {
      setViewMode("list");
    }
  };

  const openForm = () => {
    if (isPengelola) return;
    setSelectedProduct(null);
    setFormErrors({});
    setSuccessBanner(null);
    setViewMode("form");
  };

  const closeForm = () => {
    setFormErrors({});
    setName("");
    setPrice("");
    setStock("");
    setViewMode("list");
  };

  const handleSelectProduct = (prod: Product) => {
    if (selectedProduct?.id === prod.id) {
      setSelectedProduct(null);
      return;
    }
    setSelectedProduct(prod);
    setTimeout(() => {
      detailRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 50);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clientErrors = validateProductForm({ name, price, stock });
    if (
      clientErrors.banner ||
      clientErrors.name ||
      clientErrors.price ||
      clientErrors.stock
    ) {
      setFormErrors(clientErrors);
      return;
    }

    const res = addProduct({ name, price, stock });
    if (!res.ok) {
      setFormErrors(res.errors);
      return;
    }

    setProducts(res.products);
    setSelectedProduct(null);
    setName("");
    setPrice("");
    setStock("");
    setFormErrors({});
    setViewMode("list");
    setRecentlyAdded(true);
    setSuccessBanner(
      `Produk "${res.product.name}" disimpan dan ditampilkan di daftar produk.`
    );
  };

  const numericPrice = Number(price.replace(/[^\d]/g, ""));
  const numericStock = Number(stock.trim());
  const hasValidationError = Boolean(
    formErrors.banner || formErrors.name || formErrors.price || formErrors.stock
  );
  const isFormValidPreview =
    name.trim().length > 0 &&
    Number.isFinite(numericPrice) &&
    numericPrice > 0 &&
    Number.isInteger(numericStock) &&
    numericStock >= 1;

  const previewProduct: Product = {
    id: "preview",
    name: name.trim() || "Nama produk baru",
    price:
      Number.isFinite(numericPrice) && numericPrice > 0 ? numericPrice : 3000,
    stock:
      stock.trim() !== "" && Number.isFinite(numericStock) && numericStock >= 0
        ? Math.floor(numericStock)
        : 0,
    createdAt: "",
    updatedAt: "",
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
            : "Kelola katalog produk yang dijual di kantin"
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
        ) : (
          <button
            type="button"
            onClick={openForm}
            className="h-9 px-3.5 rounded-lg bg-ceashyr-orange text-white text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr inline-flex items-center gap-1.5"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            <span>Tambah produk</span>
          </button>
        )
      }
    >
      {viewMode === "form" && !isPengelola ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleFormSubmit}
            noValidate
            className="lg:col-span-7 rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-6 shadow-ceashyr-card space-y-4"
          >
            <div>
              <h2 className="text-base font-medium text-ceashyr-ink">
                Data produk baru
              </h2>
              <p className="text-xs text-ceashyr-muted mt-1">
                Lengkapi informasi produk sebelum disimpan ke penyimpanan lokal
              </p>
            </div>

            {formErrors.banner && (
              <div
                role="alert"
                className="rounded-lg bg-ceashyr-red-soft border border-ceashyr-red/30 text-ceashyr-red px-4 py-3 text-xs font-medium flex items-start gap-2"
              >
                <AlertTriangleIcon className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{formErrors.banner}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="prod-name"
                className="block text-xs font-medium text-ceashyr-ink mb-1.5"
              >
                Nama produk
              </label>
              <input
                id="prod-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (formErrors.name || formErrors.banner) {
                    setFormErrors((prev) => ({
                      ...prev,
                      name: undefined,
                      banner: undefined,
                    }));
                  }
                }}
                placeholder="Air Mineral 600 ml"
                className={`w-full h-10 px-3.5 rounded-lg border text-sm text-ceashyr-ink placeholder:text-ceashyr-muted focus:outline-none transition-colors duration-150 ease-ceashyr ${
                  formErrors.name
                    ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                    : "border-ceashyr-border bg-ceashyr-field/70 focus:bg-ceashyr-cream focus:border-ceashyr-orange"
                }`}
              />
              {formErrors.name && (
                <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                  {formErrors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="prod-price"
                className="block text-xs font-medium text-ceashyr-ink mb-1.5"
              >
                Harga jual (Rp)
              </label>
              <input
                id="prod-price"
                type="text"
                inputMode="numeric"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  if (formErrors.price || formErrors.banner) {
                    setFormErrors((prev) => ({
                      ...prev,
                      price: undefined,
                      banner: undefined,
                    }));
                  }
                }}
                placeholder="3000"
                className={`w-full h-10 px-3.5 rounded-lg border font-mono tabular-nums text-sm text-ceashyr-ink placeholder:text-ceashyr-muted focus:outline-none transition-colors duration-150 ease-ceashyr ${
                  formErrors.price
                    ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                    : "border-ceashyr-border bg-ceashyr-field/70 focus:bg-ceashyr-cream focus:border-ceashyr-orange"
                }`}
              />
              {formErrors.price && (
                <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                  {formErrors.price}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="prod-stock"
                className="block text-xs font-medium text-ceashyr-ink mb-1.5"
              >
                Stok awal
              </label>
              <input
                id="prod-stock"
                type="text"
                inputMode="numeric"
                value={stock}
                onChange={(e) => {
                  setStock(e.target.value);
                  if (formErrors.stock || formErrors.banner) {
                    setFormErrors((prev) => ({
                      ...prev,
                      stock: undefined,
                      banner: undefined,
                    }));
                  }
                }}
                placeholder="15"
                className={`w-full h-10 px-3.5 rounded-lg border font-mono tabular-nums text-sm text-ceashyr-ink placeholder:text-ceashyr-muted focus:outline-none transition-colors duration-150 ease-ceashyr ${
                  formErrors.stock
                    ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                    : "border-ceashyr-border bg-ceashyr-field/70 focus:bg-ceashyr-cream focus:border-ceashyr-orange"
                }`}
              />
              {formErrors.stock && (
                <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                  {formErrors.stock}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={closeForm}
                className="w-28 h-10 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-sm font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-1 h-10 rounded-lg bg-ceashyr-orange text-white text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                Simpan produk
              </button>
            </div>
          </form>

          {/* Panel Pratinjau */}
          <aside className="lg:col-span-5 rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-6 shadow-ceashyr-card space-y-4">
            <div>
              <h2 className="text-base font-medium text-ceashyr-ink">
                Pratinjau kartu produk
              </h2>
              <p className="text-xs text-ceashyr-muted mt-1">
                Tampilan produk di daftar kantin setelah disimpan
              </p>
            </div>

            <ProductCard
              product={previewProduct}
              badgeText={
                hasValidationError
                  ? "Perlu perbaikan"
                  : isFormValidPreview
                    ? "Siap simpan"
                    : "Draft"
              }
              badgeVariant={
                hasValidationError
                  ? "orange"
                  : isFormValidPreview
                    ? "green"
                    : "muted"
              }
            />

            <div
              className={`rounded-xl p-4 border text-xs space-y-1.5 ${
                hasValidationError
                  ? "bg-ceashyr-red-soft border-ceashyr-red/30 text-ceashyr-red"
                  : "bg-ceashyr-field/70 border-ceashyr-border text-ceashyr-secondary"
              }`}
            >
              <p className="font-medium text-ceashyr-ink">Ketentuan isian</p>
              <p>Nama produk wajib diisi</p>
              <p>Harga jual berupa angka positif di atas Rp 0</p>
              <p>Stok awal minimal 1 unit</p>
            </div>
          </aside>
        </div>
      ) : (
        <div className="space-y-4">
          {isPengelola && (
            <div className="rounded-xl bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink px-4 py-3 text-xs md:text-sm font-medium flex items-center gap-2.5">
              <LockIcon className="w-4 h-4 shrink-0" />
              <span>
                Mode Pengelola hanya dapat melihat daftar dan detail produk.
                Penambahan produk dilakukan oleh Ketua KWU.
              </span>
            </div>
          )}

          {successBanner && !isPengelola && (
            <div
              role="status"
              className="rounded-xl bg-ceashyr-green-soft border border-ceashyr-green/30 text-ceashyr-green px-4 py-3 text-xs md:text-sm font-medium flex items-center gap-2"
            >
              <CheckIcon className="w-4 h-4 shrink-0" />
              <span>{successBanner}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section
              className={`${
                selectedProduct ? "lg:col-span-8" : "lg:col-span-12"
              } rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-4`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-medium text-ceashyr-ink">
                  Total {products.length} produk di kantin
                </h2>

                {recentlyAdded && !isPengelola ? (
                  <span className="font-mono text-xs text-ceashyr-green">
                    Tersimpan (+1 produk)
                  </span>
                ) : (
                  <span className="text-xs text-ceashyr-muted">
                    {isPengelola
                      ? "Pilih kartu untuk melihat detail"
                      : "Pilih kartu untuk melihat detail atau tambah produk"}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {products.map((product) => {
                  const isSel = selectedProduct?.id === product.id;
                  return (
                    <ProductCard
                      key={product.id}
                      product={product}
                      selected={isSel}
                      badgeText={isSel ? "Dipilih" : undefined}
                      onClick={() => handleSelectProduct(product)}
                    />
                  );
                })}
              </div>
            </section>

            {selectedProduct && (
              <aside
                ref={detailRef}
                className="lg:col-span-4 rounded-2xl bg-ceashyr-cream border border-ceashyr-orange/40 p-5 md:p-6 shadow-ceashyr-card space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-medium text-ceashyr-ink">
                    Detail produk
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(null)}
                    aria-label="Tutup detail produk"
                    className="w-8 h-8 rounded-lg bg-ceashyr-field border border-ceashyr-border text-ceashyr-secondary hover:text-ceashyr-ink flex items-center justify-center transition-colors duration-150 ease-ceashyr"
                  >
                    <CloseIcon className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-xl bg-ceashyr-forest p-4 space-y-1">
                  <p className="text-base font-medium text-white">
                    {selectedProduct.name}
                  </p>
                  <p className="text-xs text-ceashyr-forest-sub">
                    {selectedProduct.category || "Produk Kantin"}
                  </p>
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-ceashyr-muted text-xs">
                      Harga jual
                    </span>
                    <span className="font-mono tabular-nums font-medium text-ceashyr-ink">
                      {formatRupiah(selectedProduct.price, true)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-ceashyr-muted text-xs">
                      Stok tersedia
                    </span>
                    <span className="font-mono tabular-nums font-medium text-ceashyr-ink">
                      {selectedProduct.stock} unit
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-ceashyr-muted text-xs">
                      Hak akses
                    </span>
                    <span className="text-xs font-medium text-ceashyr-secondary">
                      {isPengelola
                        ? "Lihat saja (Pengelola)"
                        : "Kelola penuh (Ketua KWU)"}
                    </span>
                  </div>
                </div>

                {isPengelola ? (
                  <div className="rounded-lg bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink px-3.5 py-2.5 text-xs font-medium">
                    Masuk sebagai Ketua KWU untuk menambah produk baru.
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={openForm}
                    className="w-full h-10 rounded-lg bg-ceashyr-orange text-white text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr inline-flex items-center justify-center gap-1.5"
                  >
                    <PlusIcon className="w-3.5 h-3.5" />
                    <span>Tambah produk baru</span>
                  </button>
                )}
              </aside>
            )}
          </div>
        </div>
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
