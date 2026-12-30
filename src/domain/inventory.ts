import type { Product } from "./catalog";
import { hasPackageData } from "./shipping";

export const LOW_STOCK_LIMIT = 5;

/**
 * Vistas de la lista de productos. Las de aviso solo cuentan productos activos:
 * a uno oculto no le urge nada.
 */
const VIEWS = {
  todos: () => true,
  activos: (product: Product) => product.is_active,
  inactivos: (product: Product) => !product.is_active,
  "bajo-stock": (product: Product) =>
    product.is_active && product.stock > 0 && product.stock <= LOW_STOCK_LIMIT,
  agotados: (product: Product) => product.is_active && product.stock === 0,
  "sin-medidas": (product: Product) =>
    product.is_active && !hasPackageData(product),
};

export type ProductView = keyof typeof VIEWS;

export function isProductView(value: string | null): value is ProductView {
  return value !== null && Object.hasOwn(VIEWS, value);
}

export function productsInView(
  products: Product[],
  view: ProductView,
): Product[] {
  return products.filter(VIEWS[view]);
}

export function summarizeInventory(products: Product[]) {
  return {
    lowStock: productsInView(products, "bajo-stock"),
    outOfStock: productsInView(products, "agotados"),
    withoutPackage: productsInView(products, "sin-medidas"),
    value: products.reduce(
      (total, product) => total + (product.price || 0) * (product.stock || 0),
      0,
    ),
  };
}
