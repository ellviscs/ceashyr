import type {
  Product,
  ProductCategoryFilter,
  StockAlertStatus,
} from "@/types";

export const DEFAULT_MIN_STOCK = 5;

/**
 * Menentukan apakah sebuah produk merupakan produk titipan (consignment).
 */
export function isConsignmentProduct(
  product: Pick<Product, "ownershipType" | "consignorName" | "consignorPrice">
): boolean {
  return (
    product.ownershipType === "consignment" ||
    Boolean(product.consignorName) ||
    product.consignorPrice !== undefined
  );
}

/**
 * Menormalkan nilai batas stok minimum agar produk lama di penyimpanan lokal tetap valid.
 */
export function normalizeMinStock(minStock?: number): number {
  if (
    typeof minStock !== "number" ||
    !Number.isFinite(minStock) ||
    minStock < 0
  ) {
    return DEFAULT_MIN_STOCK;
  }
  return Math.floor(minStock);
}

/**
 * Membandingkan jumlah stok aktual terhadap batas stok minimum (`US-09`).
 * Produk titipan tidak memiliki batas stok minimum sehingga statusnya hanya `out` (stok <= 0) atau `ok` (stok > 0).
 * - `out`: stok <= 0 (habis)
 * - `low`: 0 < stok <= minStock (menipis / mencapai batas minimum, khusus produk sendiri)
 * - `ok`: stok > minStock (aman)
 */
export function getProductStockStatus(
  stock: number,
  minStock: number,
  isConsignment = false
): StockAlertStatus {
  const safeStock = Number.isFinite(stock) ? Math.floor(stock) : 0;
  if (safeStock <= 0) return "out";
  if (isConsignment) return "ok";
  const safeMin = normalizeMinStock(minStock);
  if (safeStock <= safeMin) return "low";
  return "ok";
}

/**
 * Mengembalikan `true` bila stok aktual produk sudah habis atau (untuk produk sendiri) mencapai/di bawah batas minimum.
 */
export function isProductAtOrBelowMinStock(
  product: Pick<
    Product,
    "stock" | "minStock" | "ownershipType" | "consignorName" | "consignorPrice"
  >
): boolean {
  return (
    getProductStockStatus(
      product.stock,
      product.minStock,
      isConsignmentProduct(product)
    ) !== "ok"
  );
}

export interface StockAlertSummary {
  outOfStock: Product[];
  lowStock: Product[];
  allAlerts: Product[];
}

/**
 * Mengelompokkan produk yang habis dan hampir habis, diurutkan dari yang paling mendesak.
 */
export function getStockAlertSummary(products: Product[]): StockAlertSummary {
  const outOfStock: Product[] = [];
  const lowStock: Product[] = [];

  for (const product of products) {
    const status = getProductStockStatus(
      product.stock,
      product.minStock,
      isConsignmentProduct(product)
    );
    if (status === "out") {
      outOfStock.push(product);
    } else if (status === "low") {
      lowStock.push(product);
    }
  }

  lowStock.sort(
    (a, b) =>
      a.stock - normalizeMinStock(a.minStock) -
      (b.stock - normalizeMinStock(b.minStock))
  );

  return {
    outOfStock,
    lowStock,
    allAlerts: [...outOfStock, ...lowStock],
  };
}

/**
 * Memfilter produk berdasarkan kategori atau status stok menipis.
 */
export function matchesCategoryFilter(
  product: Product,
  filter: ProductCategoryFilter
): boolean {
  if (filter === "all") return true;
  if (filter === "low_stock") {
    return isProductAtOrBelowMinStock(product);
  }
  const cat = (product.category || "").toLowerCase();
  if (filter === "makanan") {
    return cat.includes("makanan") || cat.includes("snack");
  }
  if (filter === "minuman") {
    return cat.includes("minuman");
  }
  return true;
}
