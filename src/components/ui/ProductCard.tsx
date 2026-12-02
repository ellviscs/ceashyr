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
  orange: "bg-ceashyr-peach text-ceashyr-peach-ink border border-ceashyr-orange/25",
  green: "bg-ceashyr-green-soft text-ceashyr-green border border-ceashyr-green/25",
  amber: "bg-ceashyr-amber-bg text-ceashyr-amber-ink border border-ceashyr-amber-border",
  muted: "bg-ceashyr-field text-ceashyr-muted border border-ceashyr-border",
};

/**
 * Kartu produk buku kas kantin adaptif mode Terang & Gelap dengan aksen strip kiri & rel harga tabular.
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

  const borderClass = selected
    ? "border-ceashyr-orange ring-1 ring-ceashyr-orange/35"
    : stockStatus === "out"
      ? "border-ceashyr-red/60"
      : stockStatus === "low"
        ? "border-ceashyr-amber-border"
        : "border-ceashyr-border hover:border-ceashyr-border-strong";

  const stripClass = selected
    ? "before:bg-ceashyr-orange"
    : stockStatus === "out"
      ? "before:bg-ceashyr-red"
      : stockStatus === "low"
        ? "before:bg-ceashyr-amber-ink"
        : "before:bg-ceashyr-green";

  const stockColorClass =
    stockStatus === "out"
      ? "text-ceashyr-red"
      : stockStatus === "low"
        ? "text-ceashyr-amber-ink"
        : "text-ceashyr-secondary";

  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      disabled={onClick ? disabled : undefined}
      className={`relative overflow-hidden w-full min-h-[136px] rounded-xl bg-ceashyr-cream p-4 pl-5 flex flex-col justify-between gap-3 text-left border shadow-ceashyr-card transition-[background-color,border-color,box-shadow] duration-150 ease-ceashyr before:content-[''] before:absolute before:left-0 before:top-3 before:bottom-3 before:w-[3px] before:rounded-r-full ${borderClass} ${stripClass} ${
        onClick && !disabled ? "cursor-pointer hover:bg-ceashyr-field/60" : ""
      } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
    >
      <div className="flex items-start gap-3 w-full">
        {product.imageUrl && (
          <div className="w-11 h-11 rounded-lg overflow-hidden border border-ceashyr-border bg-ceashyr-field shrink-0">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2 w-full">
            <span className="text-[15px] font-medium text-ceashyr-ink leading-snug line-clamp-2">
              {product.name}
            </span>

            {resolvedBadge && (
              <span
                className={`shrink-0 px-2 py-0.5 rounded-md text-xs font-medium ${
                  BADGE_CLASSES[resolvedVariant]
                }`}
              >
                {resolvedBadge}
              </span>
            )}
          </div>

          <p className="text-xs text-ceashyr-muted truncate">
            {product.category || "Produk Kantin"} · Min{" "}
            <span className="font-mono tabular-nums">{product.minStock}</span>
          </p>
          {(product.ownershipType === "consignment" || product.consignorName) && (
            <p className="text-xs text-ceashyr-peach-ink truncate">
              Titipan{product.consignorName ? ` · ${product.consignorName}` : ""}
            </p>
          )}
        </div>
      </div>

      <div className="pt-2.5 border-t border-dashed border-ceashyr-border flex items-center justify-between gap-2 w-full">
        <div className="min-w-0">
          <span className="font-mono tabular-nums text-sm font-medium text-ceashyr-ink block truncate">
            {formatRupiah(product.price, true)}
          </span>
          {product.consignorPrice !== undefined && (
            <span className="font-mono tabular-nums text-[11px] text-ceashyr-muted block truncate">
              Seller {formatRupiah(product.consignorPrice, true)}
            </span>
          )}
        </div>
        <span className={`font-mono tabular-nums text-xs font-medium ${stockColorClass}`}>
          {rightSubtleLabel ?? formatStockLabel(product.stock)}
        </span>
      </div>
    </Wrapper>
  );
}
