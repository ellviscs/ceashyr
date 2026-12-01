"use client";

import React, { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import {
  AlertTriangleIcon,
  CashierCartIcon,
  CheckIcon,
  MinusIcon,
  PlusIcon,
} from "@/components/layout/SidebarIcons";
import { ProductCard } from "@/components/ui/ProductCard";
import { SEED_PRODUCTS } from "@/constants/seed-data";
import { formatDateTimeId, formatRupiah } from "@/lib/formatters";
import {
  createTransaction,
  getProducts,
  getSession,
} from "@/lib/storage/repository";
import type { CartItem, Product, Transaction, UserRole } from "@/types";

/**
 * Halaman Kasir — Pencatatan Penjualan & Pengurangan Stok Otomatis (US-05 & US-06).
 */
export default function KasirPage() {
  const cartRef = useRef<HTMLElement | null>(null);

  const [role, setRole] = useState<UserRole>("pengelola");
  const [email, setEmail] = useState<string | undefined>(undefined);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [lastTransaction, setLastTransaction] = useState<Transaction | null>(
    null
  );
  const [cartError, setCartError] = useState<string | null>(null);

  useEffect(() => {
    const session = getSession();
    if (session) {
      setRole(session.role);
      setEmail(session.email);
    }
    setProducts(getProducts());
  }, []);

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalAmount = cart.reduce((sum, item) => sum + item.subtotal, 0);

  const handleAddProductToCart = (product: Product) => {
    setCartError(null);
    if (lastTransaction) {
      setLastTransaction(null);
    }

    if (product.stock <= 0) {
      setCartError(`Stok "${product.name}" habis.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (!existing) {
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            unitPrice: product.price,
            qty: 1,
            subtotal: product.price,
          },
        ];
      }

      if (existing.qty >= product.stock) {
        setCartError(
          `Stok "${product.name}" sudah mencapai batas (${product.stock} unit).`
        );
        return prev;
      }

      const nextQty = existing.qty + 1;
      return prev.map((item) =>
        item.productId === product.id
          ? {
              ...item,
              qty: nextQty,
              subtotal: nextQty * item.unitPrice,
            }
          : item
      );
    });
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCartError(null);
    const product = products.find((p) => p.id === productId);
    const maxStock = product?.stock ?? 0;

    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return null;
          if (nextQty > maxStock) {
            setCartError(
              `Stok "${item.name}" hanya tersisa ${maxStock} unit.`
            );
            return item;
          }
          return {
            ...item,
            qty: nextQty,
            subtotal: nextQty * item.unitPrice,
          };
        })
        .filter((item): item is CartItem => item !== null)
    );
  };

  const handleSaveTransaction = () => {
    setCartError(null);
    const res = createTransaction(cart, email || "kasir@gmail.com");
    if (!res.ok) {
      setCartError(res.error);
      return;
    }

    setProducts(res.products);
    setLastTransaction(res.transaction);
    setCart([]);
  };

  const handleNewSale = () => {
    setLastTransaction(null);
    setCartError(null);
  };

  return (
    <AppShell
      role={role}
      activeNav="kasir"
      email={email}
      title="Kasir penjualan"
      subtitle="Pilih barang dari etalase untuk mencatat transaksi dan memperbarui stok otomatis"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Katalog Produk Kantin */}
        <section className="lg:col-span-8 rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-medium text-ceashyr-ink">
              {lastTransaction
                ? "Pilih produk — stok diperbarui"
                : `Pilih produk kantin (${products.length} item)`}
            </h2>
            <span className="text-xs text-ceashyr-muted">
              Ketuk kartu untuk menambah ke nota
            </span>
          </div>

          {lastTransaction && (
            <div
              role="status"
              className="rounded-lg bg-ceashyr-green-soft border border-ceashyr-green/30 text-ceashyr-green px-4 py-3 text-xs md:text-sm font-medium flex items-center gap-2"
            >
              <CheckIcon className="w-4 h-4 shrink-0" />
              <span>
                Transaksi{" "}
                <span className="font-mono">{lastTransaction.code}</span>{" "}
                tersimpan dan stok berkurang otomatis.
              </span>
            </div>
          )}

          {cartError && (
            <div
              role="alert"
              className="rounded-lg bg-ceashyr-red-soft border border-ceashyr-red/30 text-ceashyr-red px-4 py-2.5 text-xs font-medium flex items-center gap-2"
            >
              <AlertTriangleIcon className="w-4 h-4 shrink-0" />
              <span>{cartError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((product) => {
              const inCart = cart.find((c) => c.productId === product.id);
              const qty = inCart?.qty ?? 0;

              let badgeText = "+ Tambah";
              let badgeVariant: "orange" | "green" | "muted" = "orange";
              if (product.stock === 0) {
                badgeText = "Habis";
                badgeVariant = "muted";
              } else if (qty > 0) {
                badgeText = qty === 1 ? "Dipilih (1)" : `Dipilih ${qty}x`;
                badgeVariant = "green";
              }

              return (
                <ProductCard
                  key={product.id}
                  product={product}
                  selected={qty > 0}
                  badgeText={badgeText}
                  badgeVariant={badgeVariant}
                  disabled={product.stock === 0}
                  onClick={() => handleAddProductToCart(product)}
                />
              );
            })}
          </div>
        </section>

        {/* Panel Kanan: Keranjang atau Nota Tersimpan */}
        <aside
          ref={cartRef}
          className="lg:col-span-4 rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 shadow-ceashyr-card space-y-4"
        >
          {lastTransaction && cart.length === 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-ceashyr-green-soft text-ceashyr-green flex items-center justify-center shrink-0">
                    <CheckIcon className="w-4 h-4" />
                  </span>
                  <h2 className="text-base font-medium text-ceashyr-ink">
                    Nota tersimpan
                  </h2>
                </div>
                <span className="font-mono text-xs text-ceashyr-secondary bg-ceashyr-field border border-ceashyr-border px-2 py-0.5 rounded-md">
                  {lastTransaction.code}
                </span>
              </div>

              <div className="rounded-xl bg-ceashyr-field border border-ceashyr-border divide-y divide-ceashyr-border text-xs">
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-ceashyr-muted">Waktu</span>
                  <span className="font-mono tabular-nums text-ceashyr-ink">
                    {formatDateTimeId(lastTransaction.createdAt)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-ceashyr-muted">Jumlah item</span>
                  <span className="font-mono tabular-nums font-medium text-ceashyr-ink">
                    {lastTransaction.totalItems} pcs
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-3">
                  <span className="text-ceashyr-muted">Total bayar</span>
                  <span className="font-mono tabular-nums text-base font-medium text-ceashyr-orange">
                    {formatRupiah(lastTransaction.totalAmount, true)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleNewSale}
                className="w-full h-10 rounded-lg bg-ceashyr-orange text-white text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                Catat penjualan baru
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-medium text-ceashyr-ink">
                  Keranjang transaksi
                </h2>
                <span className="font-mono tabular-nums text-xs text-ceashyr-muted">
                  {totalItems} item
                </span>
              </div>

              {cart.length === 0 ? (
                <div className="rounded-xl border border-dashed border-ceashyr-border-strong bg-ceashyr-field/50 p-6 text-center space-y-2">
                  <div className="w-9 h-9 mx-auto rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-muted flex items-center justify-center">
                    <CashierCartIcon className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-medium text-ceashyr-ink">
                    Belum ada barang dipilih
                  </p>
                  <p className="text-xs text-ceashyr-muted leading-relaxed">
                    Pilih kartu produk di sebelah kiri untuk menambahkan pesanan
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {cart.map((item) => (
                    <div
                      key={item.productId}
                      className="rounded-xl bg-ceashyr-field border border-ceashyr-border p-3 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-ceashyr-ink truncate">
                            {item.name}
                          </p>
                          <p className="font-mono tabular-nums text-[11px] text-ceashyr-muted mt-0.5">
                            {formatRupiah(item.unitPrice, true)} / pcs
                          </p>
                        </div>
                        <p className="font-mono tabular-nums text-xs font-medium text-ceashyr-ink shrink-0">
                          {formatRupiah(item.subtotal, true)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item.productId, -1)}
                          aria-label={`Kurangi ${item.name}`}
                          className="w-8 h-8 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink flex items-center justify-center hover:bg-ceashyr-peach transition-colors duration-150 ease-ceashyr"
                        >
                          <MinusIcon className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center font-mono tabular-nums text-xs font-medium text-ceashyr-ink">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item.productId, 1)}
                          aria-label={`Tambah ${item.name}`}
                          className="w-8 h-8 rounded-lg bg-ceashyr-orange text-white flex items-center justify-center hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
                        >
                          <PlusIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-ceashyr-border">
                <div>
                  <p className="text-xs font-medium text-ceashyr-ink">
                    Total penjualan
                  </p>
                  <p className="font-mono tabular-nums text-[11px] text-ceashyr-muted">
                    {totalItems} item
                  </p>
                </div>
                <p className="font-mono tabular-nums text-xl font-medium text-ceashyr-ink">
                  {formatRupiah(totalAmount, true)}
                </p>
              </div>

              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handleSaveTransaction}
                className="w-full h-10 rounded-lg bg-ceashyr-orange text-white text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-45 disabled:cursor-not-allowed"
              >
                Simpan penjualan
              </button>
            </>
          )}
        </aside>
      </div>

      {/* Ringkasan Keranjang Mengambang khusus layar kecil */}
      {cart.length > 0 && (
        <div className="lg:hidden fixed bottom-[68px] inset-x-3 z-30 rounded-xl bg-ceashyr-forest text-white px-4 py-3 shadow-ceashyr-float flex items-center justify-between gap-3">
          <div>
            <p className="font-mono tabular-nums text-[11px] text-ceashyr-forest-sub">
              {totalItems} item di keranjang
            </p>
            <p className="font-mono tabular-nums text-sm font-medium">
              {formatRupiah(totalAmount, true)}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              cartRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              })
            }
            className="h-9 px-3.5 rounded-lg bg-ceashyr-orange text-white text-xs font-medium"
          >
            Lihat nota
          </button>
        </div>
      )}
    </AppShell>
  );
}
