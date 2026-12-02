"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  CloseIcon,
  MinusIcon,
  PlusIcon,
} from "@/components/layout/SidebarIcons";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { ProductImagePicker } from "@/features/products/components/ProductImagePicker";
import { getProductStockStatus } from "@/features/products/stock-status";
import {
  parseNonNegativeIntegerInput,
  validateProductEditForm,
} from "@/lib/validators";
import type {
  Product,
  ProductFormErrors,
  ProductUpdateInput,
  UpdateProductResult,
} from "@/types";

interface EditProductModalProps {
  product: Product;
  onSave: (id: string, input: ProductUpdateInput) => Promise<UpdateProductResult>;
  onSuccess: (result: Extract<UpdateProductResult, { ok: true }>) => void;
  onCancel: () => void;
}

/**
 * Modal Edit Produk:
 * - Otomatis terisi nama, harga jual, jumlah minimum stok, dan stok saat ini
 * - Validasi input & pratinjau status stok minimum
 * - Pembaruan harga hanya berlaku untuk transaksi baru (riwayat transaksi lama tetap)
 */
export function EditProductModal({
  product,
  onSave,
  onSuccess,
  onCancel,
}: EditProductModalProps) {
  const [name, setName] = useState(product.name);
  const [price, setPrice] = useState(String(product.price));
  const [minStock, setMinStock] = useState(String(product.minStock));
  const [stock, setStock] = useState(String(product.stock));
  const [consignorName, setConsignorName] = useState(product.consignorName ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(product.imageUrl ?? null);
  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setName(product.name);
    setPrice(String(product.price));
    setMinStock(String(product.minStock));
    setStock(String(product.stock));
    setConsignorName(product.consignorName ?? "");
    setImageUrl(product.imageUrl ?? null);
    setErrors({});
  }, [product]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSaving) {
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel, isSaving]);

  const handleStepStock = (delta: number) => {
    const parsed = parseNonNegativeIntegerInput(stock);
    const current = Number.isFinite(parsed) ? parsed : product.stock;
    const next = Math.max(0, current + delta);
    setStock(String(next));
    if (errors.stock || errors.banner) {
      setErrors((prev) => ({ ...prev, stock: undefined, banner: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: ProductUpdateInput = {
      name,
      price,
      minStock,
      stock,
      consignorName: consignorName.trim() || null,
      imageUrl,
    };
    const clientErrors = validateProductEditForm(payload);
    if (
      clientErrors.banner ||
      clientErrors.name ||
      clientErrors.price ||
      clientErrors.stock ||
      clientErrors.minStock ||
      errors.imageUrl ||
      errors.consignorName
    ) {
      setErrors({
        ...clientErrors,
        imageUrl: errors.imageUrl,
        consignorName: errors.consignorName,
      });
      return;
    }

    setIsSaving(true);
    try {
      const res = await onSave(product.id, payload);
      if (!res.ok) {
        setErrors(res.errors);
        return;
      }
      onSuccess(res);
    } finally {
      setIsSaving(false);
    }
  };

  const parsedStock = parseNonNegativeIntegerInput(stock);
  const parsedMinStock = parseNonNegativeIntegerInput(minStock);
  const previewStatus =
    Number.isFinite(parsedStock) && Number.isFinite(parsedMinStock)
      ? getProductStockStatus(parsedStock, parsedMinStock)
      : null;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-product-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) {
          onCancel();
        }
      }}
      className="fixed inset-0 z-50 bg-[var(--ceashyr-overlay)] backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto rounded-xl bg-ceashyr-cream border border-ceashyr-border p-5 sm:p-6 shadow-ceashyr-float space-y-4">
        {/* Header Modal */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="edit-product-title"
              className="text-lg font-medium text-ceashyr-ink"
            >
              Edit produk
            </h2>
            <p className="text-xs text-ceashyr-muted mt-0.5">
              Perbarui detail produk, harga jual, atau batas minimum stok
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            aria-label="Tutup modal edit produk"
            className="w-8 h-8 rounded-lg bg-ceashyr-field border border-ceashyr-border text-ceashyr-secondary hover:text-ceashyr-ink flex items-center justify-center transition-colors duration-150 ease-ceashyr shrink-0"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {errors.banner && (
          <StatusBanner variant="error" className="text-xs py-2.5">
            {errors.banner}
          </StatusBanner>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Nama Produk */}
          <div>
            <label
              htmlFor="edit-prod-name"
              className="block text-xs font-medium text-ceashyr-ink mb-1.5"
            >
              Nama produk
            </label>
            <input
              id="edit-prod-name"
              type="text"
              maxLength={100}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name || errors.banner) {
                  setErrors((prev) => ({
                    ...prev,
                    name: undefined,
                    banner: undefined,
                  }));
                }
              }}
              placeholder="Bang-Bang"
              className={`w-full h-10 px-3.5 rounded-lg border text-sm text-ceashyr-ink focus:outline-none transition-colors duration-150 ease-ceashyr ${
                errors.name
                  ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                  : "border-ceashyr-border bg-ceashyr-field/70 focus:bg-ceashyr-cream focus:border-ceashyr-orange"
              }`}
            />
            {errors.name && (
              <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                {errors.name}
              </p>
            )}
          </div>

          {/* Harga Jual */}
          <div>
            <label
              htmlFor="edit-prod-price"
              className="block text-xs font-medium text-ceashyr-ink mb-1.5"
            >
              Harga jual
            </label>
            <div
              className={`flex items-center h-10 rounded-lg border px-3.5 gap-2 transition-colors duration-150 ease-ceashyr ${
                errors.price
                  ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                  : "border-ceashyr-border bg-ceashyr-field/70 focus-within:bg-ceashyr-cream focus-within:border-ceashyr-orange"
              }`}
            >
              <span className="font-mono text-xs font-medium text-ceashyr-muted select-none">
                Rp
              </span>
              <input
                id="edit-prod-price"
                type="text"
                inputMode="numeric"
                maxLength={14}
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  if (errors.price || errors.banner) {
                    setErrors((prev) => ({
                      ...prev,
                      price: undefined,
                      banner: undefined,
                    }));
                  }
                }}
                placeholder="2500"
                className="w-full bg-transparent font-mono tabular-nums text-sm text-ceashyr-ink focus:outline-none"
              />
            </div>
            {errors.price && (
              <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                {errors.price}
              </p>
            )}
          </div>

          {/* Jumlah Minimum Stok & Stepper Stok */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <div>
              <label
                htmlFor="edit-prod-min-stock"
                className="block text-xs font-medium text-ceashyr-ink mb-1.5"
              >
                Batas stok minimum
              </label>
              <input
                id="edit-prod-min-stock"
                type="text"
                inputMode="numeric"
                maxLength={7}
                value={minStock}
                onChange={(e) => {
                  setMinStock(e.target.value);
                  if (errors.minStock || errors.banner) {
                    setErrors((prev) => ({
                      ...prev,
                      minStock: undefined,
                      banner: undefined,
                    }));
                  }
                }}
                placeholder="5"
                className={`w-full h-10 px-3.5 rounded-lg border font-mono tabular-nums text-sm text-ceashyr-ink focus:outline-none transition-colors duration-150 ease-ceashyr ${
                  errors.minStock
                    ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                    : "border-ceashyr-border bg-ceashyr-field/70 focus:bg-ceashyr-cream focus:border-ceashyr-orange"
                }`}
              />
              {errors.minStock && (
                <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                  {errors.minStock}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="edit-prod-stock"
                className="block text-xs font-medium text-ceashyr-ink mb-1.5"
              >
                Stok saat ini
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStepStock(-1)}
                  aria-label="Kurangi stok"
                  className="w-10 h-10 rounded-lg bg-ceashyr-field border border-ceashyr-border text-ceashyr-ink flex items-center justify-center hover:bg-ceashyr-peach transition-colors duration-150 ease-ceashyr shrink-0"
                >
                  <MinusIcon className="w-4 h-4" />
                </button>
                <input
                  id="edit-prod-stock"
                  type="text"
                  inputMode="numeric"
                  maxLength={7}
                  value={stock}
                  onChange={(e) => {
                    setStock(e.target.value);
                    if (errors.stock || errors.banner) {
                      setErrors((prev) => ({
                        ...prev,
                        stock: undefined,
                        banner: undefined,
                      }));
                    }
                  }}
                  className={`w-full h-10 px-2.5 rounded-lg border text-center font-mono tabular-nums text-sm font-medium text-ceashyr-ink focus:outline-none transition-colors duration-150 ease-ceashyr ${
                    errors.stock
                      ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                      : "border-ceashyr-border bg-ceashyr-field/70 focus:bg-ceashyr-cream focus:border-ceashyr-orange"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => handleStepStock(1)}
                  aria-label="Tambah stok"
                  className="w-10 h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange flex items-center justify-center hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr shrink-0"
                >
                  <PlusIcon className="w-4 h-4" />
                </button>
              </div>
              {errors.stock && (
                <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                  {errors.stock}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-prod-consignor"
              className="block text-xs font-medium text-ceashyr-ink mb-1.5"
            >
              Nama penitip (opsional · barang titipan)
            </label>
            <input
              id="edit-prod-consignor"
              type="text"
              maxLength={80}
              value={consignorName}
              onChange={(e) => {
                setConsignorName(e.target.value);
                if (errors.consignorName || errors.banner) {
                  setErrors((prev) => ({
                    ...prev,
                    consignorName: undefined,
                    banner: undefined,
                  }));
                }
              }}
              placeholder="Kosongkan jika stok kantin sendiri, mis. Bu Sari"
              className={`w-full h-10 px-3.5 rounded-lg border text-sm text-ceashyr-ink placeholder:text-ceashyr-muted focus:outline-none transition-colors duration-150 ease-ceashyr ${
                errors.consignorName
                  ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                  : "border-ceashyr-border bg-ceashyr-field/70 focus:bg-ceashyr-cream focus:border-ceashyr-orange"
              }`}
            />
            {errors.consignorName && (
              <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                {errors.consignorName}
              </p>
            )}
          </div>

          {/* Indikator Live Status Stok & Catatan Immutabilitas Riwayat */}
          <ProductImagePicker
            imageUrl={imageUrl}
            error={errors.imageUrl}
            disabled={isSaving}
            onChange={(nextUrl) => setImageUrl(nextUrl)}
            onError={(msg) =>
              setErrors((prev) => ({ ...prev, imageUrl: msg }))
            }
          />

          <div className="rounded-lg bg-ceashyr-field border border-ceashyr-border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-ceashyr-muted">
              Harga baru hanya berlaku untuk transaksi berikutnya.
            </span>
            {previewStatus && (
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                  previewStatus === "out"
                    ? "bg-ceashyr-red-soft text-ceashyr-red"
                    : previewStatus === "low"
                      ? "bg-ceashyr-amber-bg text-ceashyr-amber-ink"
                      : "bg-ceashyr-green-soft text-ceashyr-green"
                }`}
              >
                {previewStatus === "out"
                  ? "Stok habis"
                  : previewStatus === "low"
                    ? "Hampir habis (≤ min)"
                    : "Stok aman"}
              </span>
            )}
          </div>

          {/* Tombol Footer */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSaving}
              className="px-4 h-10 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-60"
            >
              {isSaving ? "Menyimpan..." : "Simpan perubahan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(modalContent, document.body);
}
