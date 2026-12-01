import React from "react";
import { getProductStockStatus } from "@/features/products/stock-status";
import { formatRupiah, formatStockLabel } from "@/lib/formatters";
import type { Product } from "@/types";

interface ProductCardProps {
  product: Product;
  selected?: boolean;
  badgeText?: string;
  badgeVariant?: "orange" | "green" | "muted" | "amber";
  rightSubtleLabel?: string;
  onClick?: () => void;
  disabled?: boolean;
}

const BADGE_CLASSES = {
  orange: "bg-ceashyr-orange text-white",
  green: "bg-ceashyr-green text-white",
  amber: "bg-ceashyr-amber-ink text-white",
  muted: "bg-white/15 text-ceashyr-forest-sub",
};

/**
 * Kartu produk papan kantin hijau hutan (#3A4C3C) dengan angka harga & stok tabular sejajar.
 * Menampilkan penanda otomatis `Habis` / `Menipis` saat stok mencapai atau di bawah `minStock`.
 */
export function ProductCard({
  product,
  selected = false,
  badgeText,
  badgeVariant,
  rightSubtleLabel,
  onClick,
  disabled = false,
}: ProductCardProps) {
  const stockStatus = getProductStockStatus(product.stock, product.minStock);
  const isNewHighlighted = product.isNew && !selected;

  let autoBadge: string | undefined;
  let autoVariant: "orange" | "green" | "muted" | "amber" = "orange";
  if (product.isNew) {
    autoBadge = "Baru";
    autoVariant = "green";
  } else if (stockStatus === "out") {
    autoBadge = "Habis";
    autoVariant = "muted";
  } else if (stockStatus === "low") {
    autoBadge = "Menipis";
    autoVariant = "amber";
  }

  const resolvedBadge = badgeText ?? autoBadge;
  const resolvedVariant = badgeVariant ?? (badgeText ? "orange" : autoVariant);

  const ringClass = selected
    ? "border-ceashyr-orange ring-1 ring-ceashyr-orange/35"
    : isNewHighlighted
      ? "border-ceashyr-green ring-1 ring-ceashyr-green/40"
      : stockStatus === "out"
        ? "border-ceashyr-red"
        : stockStatus === "low"
          ? "border-ceashyr-amber-ink/70"
          : "border-transparent";

  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      disabled={onClick ? disabled : undefined}
      className={`w-full h-36 rounded-xl bg-ceashyr-forest p-4 flex flex-col justify-between text-left border shadow-ceashyr-box transition-[background-color,box-shadow,border-color] duration-150 ease-ceashyr ${ringClass} ${
        onClick && !disabled
          ? "cursor-pointer hover:bg-ceashyr-forest-hover"
          : ""
      } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
    >
      <div className="flex items-start justify-between gap-2 w-full">
        <span className="text-[15px] font-medium text-white leading-snug line-clamp-2">
          {product.name}
        </span>

        {resolvedBadge && (
          <span
            className={`shrink-0 px-2 py-0.5 rounded-md text-[11px] font-medium ${
              BADGE_CLASSES[resolvedVariant]
            }`}
          >
            {resolvedBadge}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 w-full">
        <span className="font-mono tabular-nums text-sm text-ceashyr-forest-sub">
          {formatRupiah(product.price, true)}
        </span>
        <span className="font-mono tabular-nums text-xs font-medium text-white">
          {rightSubtleLabel ?? formatStockLabel(product.stock)}
        </span>
      </div>
    </Wrapper>
  );
}
