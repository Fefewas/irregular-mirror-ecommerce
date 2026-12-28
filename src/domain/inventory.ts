import type { Product } from "./catalog";

export const LOW_STOCK_LIMIT = 5;

export function summarizeInventory(products: Product[]) {
  return {
    lowStock: products.filter(
      (p) => p.stock > 0 && p.stock <= LOW_STOCK_LIMIT,
    ),
    outOfStock: products.filter((p) => p.stock === 0),
    value: products.reduce(
      (total, product) => total + (product.price || 0) * (product.stock || 0),
      0,
    ),
  };
}
