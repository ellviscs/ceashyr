"use client";

import React, { useState } from "react";
import { AlertTriangleIcon } from "@/components/layout/SidebarIcons";
import { ProductCard } from "@/components/ui/ProductCard";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { ProductImagePicker } from "@/features/products/components/ProductImagePicker";
import {
  DEFAULT_MIN_STOCK,
  getProductStockStatus,
} from "@/features/products/stock-status";
import { formatRupiah } from "@/lib/formatters";
import {
  parseNonNegativeIntegerInput,
  parsePositiveRupiahInput,
  validateProductForm,
} from "@/lib/validators";
import type {
  AddProductResult,
  Product,
  ProductFormErrors,
  ProductFormInput,
  ProductOwnershipType,
} from "@/types";

interface ProductFormProps {
  onCreateProduct: (input: ProductFormInput) => Promise<AddProductResult>;
  onSuccess: (result: Extract<AddProductResult, { ok: true }>) => void;
  onCancel: () => void;
}

/**
 * Form Tambah Produk beserta input Batas Stok Minimum & live preview kartu produk (US-01 & US-09).
 */
export function ProductForm({
  onCreateProduct,
  onSuccess,
  onCancel,
}: ProductFormProps) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [minStock, setMinStock] = useState(String(DEFAULT_MIN_STOCK));
  const [category, setCategory] = useState("Makanan Ringan");
  const [ownershipType, setOwnershipType] =
    useState<ProductOwnershipType>("own");
  const [consignorName, setConsignorName] = useState("");
  const [consignorPrice, setConsignorPrice] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<ProductFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isConsignment = ownershipType === "consignment";
    const payload: ProductFormInput = {
      name,
      price,
      stock,
      minStock: isConsignment ? "0" : minStock,
      category,
      ownershipType,
      consignorName: isConsignment ? consignorName.trim() : null,
      consignorPrice: isConsignment ? consignorPrice.trim() : null,
      imageUrl,
    };
    const clientErrors = validateProductForm(payload);
    if (
      clientErrors.banner ||
      clientErrors.name ||
      clientErrors.price ||
      clientErrors.stock ||
      clientErrors.minStock ||
      clientErrors.consignorName ||
      clientErrors.consignorPrice ||
      formErrors.imageUrl
    ) {
      setFormErrors({
        ...clientErrors,
        imageUrl: formErrors.imageUrl,
      });
      return;
    }

    setIsSaving(true);
    try {
      const res = await onCreateProduct(payload);
      if (!res.ok) {
        setFormErrors(res.errors);
        return;
      }

      setName("");
      setPrice("");
      setStock("");
      setMinStock(String(DEFAULT_MIN_STOCK));
      setOwnershipType("own");
      setConsignorName("");
      setConsignorPrice("");
      setImageUrl(null);
      setFormErrors({});
      onSuccess(res);
    } finally {
      setIsSaving(false);
    }
  };

  const numericPrice = parsePositiveRupiahInput(price);
  const numericConsignorPrice = parsePositiveRupiahInput(consignorPrice);
  const numericStock = parseNonNegativeIntegerInput(stock);
  const numericMinStock = parseNonNegativeIntegerInput(minStock);
  const isConsignment = ownershipType === "consignment";
  const hasMarginPreview =
    isConsignment &&
    Number.isFinite(numericPrice) &&
    numericPrice > 0 &&
    Number.isFinite(numericConsignorPrice) &&
    numericConsignorPrice > 0;
  const marginDiff = hasMarginPreview
    ? numericPrice - numericConsignorPrice
    : 0;

  const hasValidationError = Boolean(
    formErrors.banner ||
      formErrors.name ||
      formErrors.price ||
      formErrors.stock ||
      formErrors.minStock ||
      formErrors.consignorName ||
      formErrors.consignorPrice
  );
  const isFormValidPreview =
    name.trim().length > 0 &&
    Number.isFinite(numericPrice) &&
    numericPrice > 0 &&
    Number.isFinite(numericStock) &&
    numericStock >= 1 &&
    (isConsignment
      ? consignorName.trim().length > 0 &&
        Number.isFinite(numericConsignorPrice) &&
        numericConsignorPrice > 0
      : Number.isFinite(numericMinStock) && numericMinStock >= 0);

  const resolvedStock =
    Number.isFinite(numericStock) && numericStock >= 0 ? numericStock : 0;
  const resolvedMinStock = isConsignment
    ? 0
    : Number.isFinite(numericMinStock) && numericMinStock >= 0
      ? numericMinStock
      : DEFAULT_MIN_STOCK;
  const previewStockStatus = getProductStockStatus(
    resolvedStock,
    resolvedMinStock,
    isConsignment
  );

  const previewProduct: Product = {
    id: "preview",
    name: name.trim() || "Nama produk baru",
    price: Number.isFinite(numericPrice) && numericPrice > 0 ? numericPrice : 3000,
    stock: resolvedStock,
    minStock: resolvedMinStock,
    category,
    ownershipType,
    consignorName: isConsignment ? consignorName.trim() || "Penitip" : undefined,
    consignorPrice:
      isConsignment &&
      Number.isFinite(numericConsignorPrice) &&
      numericConsignorPrice > 0
        ? numericConsignorPrice
        : undefined,
    imageUrl: imageUrl ?? undefined,
    createdAt: "",
    updatedAt: "",
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="lg:col-span-7 rounded-xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-4"
      >
        <div>
          <h2 className="text-base font-medium text-ceashyr-ink">
            Data produk baru
          </h2>
          <p className="text-xs text-ceashyr-muted mt-1">
            {isConsignment
              ? "Lengkapi data produk titipan sebelum disimpan."
              : "Lengkapi data produk baru beserta batas stok minimum sebelum disimpan."}
          </p>
        </div>

        {formErrors.banner && (
          <StatusBanner variant="error" className="text-xs">
            {formErrors.banner}
          </StatusBanner>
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
            maxLength={100}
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
          <span className="block text-xs font-medium text-ceashyr-ink mb-1.5">
            Jenis produk
          </span>
          <div
            role="group"
            aria-label="Pilih jenis produk"
            className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-ceashyr-field border border-ceashyr-border"
          >
            <button
              type="button"
              onClick={() => {
                setOwnershipType("own");
                setFormErrors((prev) => ({
                  ...prev,
                  consignorName: undefined,
                  consignorPrice: undefined,
                  banner: undefined,
                }));
              }}
              className={`h-8 rounded-md text-xs font-medium transition-[background-color,color] duration-150 ease-ceashyr ${
                ownershipType === "own"
                  ? "bg-ceashyr-cream text-ceashyr-ink shadow-ceashyr-card"
                  : "text-ceashyr-muted hover:text-ceashyr-ink"
              }`}
            >
              Produk sendiri
            </button>
            <button
              type="button"
              onClick={() => {
                setOwnershipType("consignment");
                setFormErrors((prev) => ({
                  ...prev,
                  minStock: undefined,
                  banner: undefined,
                }));
              }}
              className={`h-8 rounded-md text-xs font-medium transition-[background-color,color] duration-150 ease-ceashyr ${
                ownershipType === "consignment"
                  ? "bg-ceashyr-cream text-ceashyr-ink shadow-ceashyr-card"
                  : "text-ceashyr-muted hover:text-ceashyr-ink"
              }`}
            >
              Produk titipan
            </button>
          </div>
        </div>

        {isConsignment ? (
          <div className="rounded-xl bg-ceashyr-field/60 border border-ceashyr-border p-4 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="prod-consignor"
                  className="block text-xs font-medium text-ceashyr-ink mb-1.5"
                >
                  Nama penitip
                </label>
                <input
                  id="prod-consignor"
                  type="text"
                  maxLength={80}
                  value={consignorName}
                  onChange={(e) => {
                    setConsignorName(e.target.value);
                    if (formErrors.consignorName || formErrors.banner) {
                      setFormErrors((prev) => ({
                        ...prev,
                        consignorName: undefined,
                        banner: undefined,
                      }));
                    }
                  }}
                  placeholder="Mis. Bu Sari"
                  className={`w-full h-10 px-3.5 rounded-lg border text-sm text-ceashyr-ink placeholder:text-ceashyr-muted focus:outline-none transition-colors duration-150 ease-ceashyr ${
                    formErrors.consignorName
                      ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                      : "border-ceashyr-border bg-ceashyr-cream focus:border-ceashyr-orange"
                  }`}
                />
                {formErrors.consignorName && (
                  <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                    {formErrors.consignorName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="prod-category"
                  className="block text-xs font-medium text-ceashyr-ink mb-1.5"
                >
                  Kategori
                </label>
                <select
                  id="prod-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-ceashyr-border bg-ceashyr-cream text-sm text-ceashyr-ink focus:outline-none focus:border-ceashyr-orange transition-colors duration-150 ease-ceashyr"
                >
                  <option value="Makanan Ringan">Makanan Ringan</option>
                  <option value="Minuman Kemasan">Minuman Kemasan</option>
                  <option value="Produk Kantin">Produk Kantin</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="prod-consignor-price"
                  className="block text-xs font-medium text-ceashyr-ink mb-1.5"
                >
                  Harga titipan / harga asli seller (Rp)
                </label>
                <input
                  id="prod-consignor-price"
                  type="text"
                  inputMode="numeric"
                  maxLength={14}
                  value={consignorPrice}
                  onChange={(e) => {
                    setConsignorPrice(e.target.value);
                    if (formErrors.consignorPrice || formErrors.banner) {
                      setFormErrors((prev) => ({
                        ...prev,
                        consignorPrice: undefined,
                        banner: undefined,
                      }));
                    }
                  }}
                  placeholder="2500"
                  className={`w-full h-10 px-3.5 rounded-lg border font-mono tabular-nums text-sm text-ceashyr-ink placeholder:font-sans placeholder:text-ceashyr-muted focus:outline-none transition-colors duration-150 ease-ceashyr ${
                    formErrors.consignorPrice
                      ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                      : "border-ceashyr-border bg-ceashyr-cream focus:border-ceashyr-orange"
                  }`}
                />
                {formErrors.consignorPrice && (
                  <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                    {formErrors.consignorPrice}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="prod-price"
                  className="block text-xs font-medium text-ceashyr-ink mb-1.5"
                >
                  Harga jual di kantin (Rp)
                </label>
                <input
                  id="prod-price"
                  type="text"
                  inputMode="numeric"
                  maxLength={14}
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
                  className={`w-full h-10 px-3.5 rounded-lg border font-mono tabular-nums text-sm text-ceashyr-ink placeholder:font-sans placeholder:text-ceashyr-muted focus:outline-none transition-colors duration-150 ease-ceashyr ${
                    formErrors.price
                      ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                      : "border-ceashyr-border bg-ceashyr-cream focus:border-ceashyr-orange"
                  }`}
                />
                {formErrors.price && (
                  <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                    {formErrors.price}
                  </p>
                )}
              </div>
            </div>

            {hasMarginPreview && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs font-medium flex items-center justify-between gap-2 ${
                  marginDiff >= 0
                    ? "bg-ceashyr-green-soft border-ceashyr-green/25 text-ceashyr-green"
                    : "bg-ceashyr-amber-bg border-ceashyr-amber-border text-ceashyr-amber-ink"
                }`}
              >
                <span>
                  {marginDiff >= 0
                    ? "Selisih / margin kantin"
                    : "Harga jual lebih rendah dari harga titipan"}
                </span>
                <span className="font-mono tabular-nums">
                  {marginDiff >= 0 ? "+" : "-"}
                  {formatRupiah(Math.abs(marginDiff), true)} / pcs
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                maxLength={14}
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
                className={`w-full h-10 px-3.5 rounded-lg border font-mono tabular-nums text-sm text-ceashyr-ink placeholder:font-sans placeholder:text-ceashyr-muted focus:outline-none transition-colors duration-150 ease-ceashyr ${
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
                htmlFor="prod-category"
                className="block text-xs font-medium text-ceashyr-ink mb-1.5"
              >
                Kategori
              </label>
              <select
                id="prod-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-ceashyr-border bg-ceashyr-field text-sm text-ceashyr-ink focus:outline-none focus:bg-ceashyr-cream focus:border-ceashyr-orange transition-colors duration-150 ease-ceashyr"
              >
                <option value="Makanan Ringan">Makanan Ringan</option>
                <option value="Minuman Kemasan">Minuman Kemasan</option>
                <option value="Produk Kantin">Produk Kantin</option>
              </select>
            </div>
          </div>
        )}

        <div
          className={
            isConsignment ? "" : "grid grid-cols-1 sm:grid-cols-2 gap-4"
          }
        >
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
              maxLength={7}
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
              placeholder="Jumlah barang"
              className={`w-full h-10 px-3.5 rounded-lg border font-mono tabular-nums text-sm text-ceashyr-ink placeholder:font-sans placeholder:text-ceashyr-muted focus:outline-none transition-colors duration-150 ease-ceashyr ${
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

          {!isConsignment && (
            <div>
              <label
                htmlFor="prod-min-stock"
                className="block text-xs font-medium text-ceashyr-ink mb-1.5"
              >
                Batas stok minimum
              </label>
              <input
                id="prod-min-stock"
                type="text"
                inputMode="numeric"
                maxLength={7}
                value={minStock}
                onChange={(e) => {
                  setMinStock(e.target.value);
                  if (formErrors.minStock || formErrors.banner) {
                    setFormErrors((prev) => ({
                      ...prev,
                      minStock: undefined,
                      banner: undefined,
                    }));
                  }
                }}
                placeholder="5"
                className={`w-full h-10 px-3.5 rounded-lg border font-mono tabular-nums text-sm text-ceashyr-ink placeholder:font-sans placeholder:text-ceashyr-muted focus:outline-none transition-colors duration-150 ease-ceashyr ${
                  formErrors.minStock
                    ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                    : "border-ceashyr-border bg-ceashyr-field/70 focus:bg-ceashyr-cream focus:border-ceashyr-orange"
                }`}
              />
              {formErrors.minStock && (
                <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                  {formErrors.minStock}
                </p>
              )}
            </div>
          )}
        </div>

        <ProductImagePicker
          imageUrl={imageUrl}
          error={formErrors.imageUrl}
          disabled={isSaving}
          onChange={(nextUrl) => setImageUrl(nextUrl)}
          onError={(msg) =>
            setFormErrors((prev) => ({ ...prev, imageUrl: msg }))
          }
        />

        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="w-32 h-10 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-sm font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="flex-1 h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-60"
          >
            {isSaving ? "Menyimpan..." : "Simpan produk"}
          </button>
        </div>
      </form>

      {/* Panel Pratinjau Kartu Produk */}
      <SurfaceCard as="aside" className="lg:col-span-5 p-5 md:p-6 space-y-4">
        <div>
          <h2 className="text-base font-medium text-ceashyr-ink">
            Pratinjau kartu produk
          </h2>
          <p className="text-xs text-ceashyr-muted mt-0.5">
            Tampilan produk dan indikator stok setelah disimpan:
          </p>
        </div>

        <ProductCard
          product={previewProduct}
          badgeText={
            hasValidationError
              ? "Perlu cek"
              : isFormValidPreview && previewStockStatus === "low"
                ? "Menipis"
                : isFormValidPreview
                  ? "Siap"
                  : "Draft"
          }
          badgeVariant={
            hasValidationError
              ? "orange"
              : isFormValidPreview && previewStockStatus === "low"
                ? "amber"
                : isFormValidPreview
                  ? "green"
                  : "muted"
          }
        />

        {!isConsignment && stock.trim() !== "" && previewStockStatus !== "ok" && (
          <StatusBanner variant="warning" className="text-xs py-2.5">
            <div className="flex items-start gap-2">
              <AlertTriangleIcon className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                Stok awal ({resolvedStock}) sudah mencapai/di bawah batas
                minimum ({resolvedMinStock}) — produk akan ditandai hampir habis.
              </span>
            </div>
          </StatusBanner>
        )}

        <div
          className={`rounded-xl p-4 border text-xs space-y-1.5 ${
            hasValidationError
              ? "bg-ceashyr-red-soft border-ceashyr-red/30 text-ceashyr-red"
              : "bg-ceashyr-field/70 border-ceashyr-border text-ceashyr-secondary"
          }`}
        >
          <p
            className={`font-medium ${
              hasValidationError ? "text-ceashyr-red" : "text-ceashyr-ink"
            }`}
          >
            Ketentuan isian
          </p>
          <p>Nama produk wajib diisi (tidak boleh kosong)</p>
          <p>Harga jual wajib berupa angka positif (&gt; Rp 0)</p>
          <p>
            {isConsignment
              ? "Stok awal minimal 1 unit (produk titipan tanpa batas stok minimum)"
              : "Stok awal minimal 1 unit dan batas minimum angka bulat (≥ 0)"}
          </p>
        </div>
      </SurfaceCard>
    </div>
  );
}
