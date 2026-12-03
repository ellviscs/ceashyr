"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  CloseIcon,
  MinusIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/layout/SidebarIcons";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { ProductImagePicker } from "@/features/products/components/ProductImagePicker";
import {
  DEFAULT_MIN_STOCK,
  getProductStockStatus,
  isConsignmentProduct,
} from "@/features/products/stock-status";
import { formatRupiah } from "@/lib/formatters";
import {
  parseNonNegativeIntegerInput,
  parsePositiveRupiahInput,
  validateProductEditForm,
} from "@/lib/validators";
import type {
  DeleteProductResult,
  Product,
  ProductFormErrors,
  ProductOwnershipType,
  ProductUpdateInput,
  UpdateProductResult,
} from "@/types";

interface EditProductModalProps {
  product: Product;
  onSave: (id: string, input: ProductUpdateInput) => Promise<UpdateProductResult>;
  onSuccess: (result: Extract<UpdateProductResult, { ok: true }>) => void;
  onDelete?: (id: string) => Promise<DeleteProductResult>;
  onDeleted?: (
    result: Extract<DeleteProductResult, { ok: true }>,
    productName: string
  ) => void;
  onCancel: () => void;
}

function resolveInitialOwnership(product: Product): ProductOwnershipType {
  return isConsignmentProduct(product) ? "consignment" : "own";
}

/**
 * Modal Edit Produk:
 * - Otomatis terisi jenis produk (produk sendiri / titipan), nama, harga jual, harga titipan, stok minimum (khusus produk sendiri), dan stok saat ini
 * - Validasi input & pratinjau status stok
 * - Pembaruan harga hanya berlaku untuk transaksi baru (riwayat transaksi lama tetap)
 */
export function EditProductModal({
  product,
  onSave,
  onSuccess,
  onDelete,
  onDeleted,
  onCancel,
}: EditProductModalProps) {
  const [name, setName] = useState(product.name);
  const [ownershipType, setOwnershipType] = useState<ProductOwnershipType>(() =>
    resolveInitialOwnership(product)
  );
  const [price, setPrice] = useState(String(product.price));
  const [minStock, setMinStock] = useState(String(product.minStock));
  const [stock, setStock] = useState(String(product.stock));
  const [consignorName, setConsignorName] = useState(product.consignorName ?? "");
  const [consignorPrice, setConsignorPrice] = useState(
    product.consignorPrice !== undefined ? String(product.consignorPrice) : ""
  );
  const [imageUrl, setImageUrl] = useState<string | null>(product.imageUrl ?? null);
  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setName(product.name);
    setOwnershipType(resolveInitialOwnership(product));
    setPrice(String(product.price));
    setMinStock(String(product.minStock));
    setStock(String(product.stock));
    setConsignorName(product.consignorName ?? "");
    setConsignorPrice(
      product.consignorPrice !== undefined ? String(product.consignorPrice) : ""
    );
    setImageUrl(product.imageUrl ?? null);
    setErrors({});
    setConfirmDelete(false);
  }, [product]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSaving && !isDeleting) {
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel, isSaving, isDeleting]);

  const handleConfirmDelete = async () => {
    if (!onDelete) return;
    setIsDeleting(true);
    try {
      const res = await onDelete(product.id);
      if (!res.ok) {
        setErrors((prev) => ({ ...prev, banner: res.error }));
        setConfirmDelete(false);
        return;
      }
      onDeleted?.(res, product.name);
    } finally {
      setIsDeleting(false);
    }
  };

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
    const isConsignment = ownershipType === "consignment";
    const payload: ProductUpdateInput = {
      name,
      price,
      minStock: isConsignment ? "0" : minStock,
      stock,
      ownershipType,
      consignorName: isConsignment ? consignorName.trim() : null,
      consignorPrice: isConsignment ? consignorPrice.trim() : null,
      imageUrl,
    };
    const clientErrors = validateProductEditForm(payload);
    if (
      clientErrors.banner ||
      clientErrors.name ||
      clientErrors.price ||
      clientErrors.stock ||
      clientErrors.minStock ||
      clientErrors.consignorName ||
      clientErrors.consignorPrice ||
      errors.imageUrl
    ) {
      setErrors({
        ...clientErrors,
        imageUrl: errors.imageUrl,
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
  const numericPrice = parsePositiveRupiahInput(price);
  const numericConsignorPrice = parsePositiveRupiahInput(consignorPrice);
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
  const previewStatus = isConsignment
    ? Number.isFinite(parsedStock)
      ? getProductStockStatus(parsedStock, 0, true)
      : null
    : Number.isFinite(parsedStock) && Number.isFinite(parsedMinStock)
      ? getProductStockStatus(parsedStock, parsedMinStock, false)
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
              {isConsignment
                ? "Perbarui detail produk titipan, harga jual, atau stok"
                : "Perbarui detail produk, harga jual, atau batas minimum stok"}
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

          {/* Jenis Produk */}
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
                  if (minStock === "0" && isConsignmentProduct(product)) {
                    setMinStock(String(DEFAULT_MIN_STOCK));
                  }
                  setErrors((prev) => ({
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
                  setErrors((prev) => ({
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
            <div className="rounded-xl bg-ceashyr-field/60 border border-ceashyr-border p-3.5 space-y-3">
              <div>
                <label
                  htmlFor="edit-prod-consignor"
                  className="block text-xs font-medium text-ceashyr-ink mb-1.5"
                >
                  Nama penitip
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
                  placeholder="Mis. Bu Sari"
                  className={`w-full h-10 px-3.5 rounded-lg border text-sm text-ceashyr-ink placeholder:text-ceashyr-muted focus:outline-none transition-colors duration-150 ease-ceashyr ${
                    errors.consignorName
                      ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                      : "border-ceashyr-border bg-ceashyr-cream focus:border-ceashyr-orange"
                  }`}
                />
                {errors.consignorName && (
                  <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                    {errors.consignorName}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="edit-prod-consignor-price"
                    className="block text-xs font-medium text-ceashyr-ink mb-1.5"
                  >
                    Harga titipan (seller)
                  </label>
                  <div
                    className={`flex items-center h-10 rounded-lg border px-3 gap-1.5 transition-colors duration-150 ease-ceashyr ${
                      errors.consignorPrice
                        ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                        : "border-ceashyr-border bg-ceashyr-cream focus-within:border-ceashyr-orange"
                    }`}
                  >
                    <span className="font-mono text-xs font-medium text-ceashyr-muted select-none">
                      Rp
                    </span>
                    <input
                      id="edit-prod-consignor-price"
                      type="text"
                      inputMode="numeric"
                      maxLength={14}
                      value={consignorPrice}
                      onChange={(e) => {
                        setConsignorPrice(e.target.value);
                        if (errors.consignorPrice || errors.banner) {
                          setErrors((prev) => ({
                            ...prev,
                            consignorPrice: undefined,
                            banner: undefined,
                          }));
                        }
                      }}
                      placeholder="2000"
                      className="w-full bg-transparent font-mono tabular-nums text-sm text-ceashyr-ink focus:outline-none"
                    />
                  </div>
                  {errors.consignorPrice && (
                    <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                      {errors.consignorPrice}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-prod-price"
                    className="block text-xs font-medium text-ceashyr-ink mb-1.5"
                  >
                    Harga jual di kantin
                  </label>
                  <div
                    className={`flex items-center h-10 rounded-lg border px-3 gap-1.5 transition-colors duration-150 ease-ceashyr ${
                      errors.price
                        ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                        : "border-ceashyr-border bg-ceashyr-cream focus-within:border-ceashyr-orange"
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
                      ? "Margin kantin"
                      : "Harga jual di bawah harga titipan"}
                  </span>
                  <span className="font-mono tabular-nums">
                    {marginDiff >= 0 ? "+" : "-"}
                    {formatRupiah(Math.abs(marginDiff), true)} / pcs
                  </span>
                </div>
              )}
            </div>
          ) : (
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
          )}

          {/* Jumlah Minimum Stok & Stepper Stok */}
          <div
            className={
              isConsignment
                ? ""
                : "grid grid-cols-1 sm:grid-cols-2 gap-4 items-start"
            }
          >
            {!isConsignment && (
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
            )}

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
          {confirmDelete && onDelete ? (
            <div className="rounded-xl border border-ceashyr-red/30 bg-ceashyr-red-soft p-3.5 space-y-2.5">
              <p className="text-xs font-medium text-ceashyr-red">
                Hapus <span className="font-semibold">&ldquo;{product.name}&rdquo;</span>{" "}
                dari katalog? Riwayat transaksi lama tetap tersimpan.
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setConfirmDelete(false)}
                  className="px-3.5 h-9 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => void handleConfirmDelete()}
                  className="px-4 h-9 rounded-lg bg-ceashyr-red text-white text-xs font-medium hover:opacity-90 transition-opacity duration-150 ease-ceashyr disabled:opacity-60"
                >
                  {isDeleting ? "Menghapus..." : "Ya, hapus"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
              {onDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  disabled={isSaving}
                  className="px-3.5 h-10 rounded-lg bg-ceashyr-red-soft border border-ceashyr-red/30 text-ceashyr-red text-xs font-medium hover:bg-ceashyr-red hover:text-white transition-colors duration-150 ease-ceashyr inline-flex items-center gap-1.5"
                >
                  <TrashIcon className="w-3.5 h-3.5" />
                  <span>Hapus produk</span>
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2.5">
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
            </div>
          )}
        </form>
      </div>
    </div>
  );

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(modalContent, document.body);
}
