import React from "react";
import type { Product } from "@/types";
import { formatRupiah, formatStockLabel } from "@/lib/formatters";

interface ProductCardProps {
  product: Product;
  selected?: boolean;
  badgeText?: string;
  badgeVariant?: "orange" | "green" | "muted";
  rightSubtleLabel?: string;
  onClick?: () => void;
  disabled?: boolean;
}

const BADGE_CLASSES = {
  orange: "bg-ceashyr-orange text-white",
  green: "bg-ceashyr-green text-white",
  muted: "bg-white/15 text-ceashyr-forest-sub",
};

/**
 * Kartu produk papan kantin hijau hutan (#3A4C3C) dengan angka harga & stok tabular sejajar.
 */
export function ProductCard({
  product,
  selected = false,
  badgeText,
  badgeVariant = "orange",
  rightSubtleLabel,
  onClick,
  disabled = false,
}: ProductCardProps) {
  const isNewHighlighted = product.isNew && !selected;
  const resolvedBadge = badgeText ?? (product.isNew ? "Baru" : undefined);

  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      disabled={onClick ? disabled : undefined}
      className={`w-full h-36 rounded-xl bg-ceashyr-forest p-4 flex flex-col justify-between text-left shadow-ceashyr-box transition-[background-color,border-color,transform] duration-150 ease-ceashyr ${
        selected
          ? "ring-2 ring-ceashyr-orange border border-ceashyr-orange"
          : isNewHighlighted
            ? "ring-2 ring-ceashyr-green border border-ceashyr-green"
            : "border border-transparent"
      } ${
        onClick && !disabled
          ? "cursor-pointer hover:bg-ceashyr-forest-hover active:scale-[0.98]"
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
              BADGE_CLASSES[badgeVariant]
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
