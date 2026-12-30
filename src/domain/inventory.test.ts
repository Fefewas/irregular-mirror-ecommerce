import { expect, it } from "vitest";
import type { Product } from "./catalog";
import { isProductView, productsInView, summarizeInventory } from "./inventory";

const box = {
  package_length_cm: 1,
  package_width_cm: 1,
  package_height_cm: 1,
  package_weight_kg: 1,
};
const products = [
  { id: "bien", is_active: true, stock: 6, price: 10, ...box },
  { id: "bajo", is_active: true, stock: 5, price: 10, ...box },
  { id: "agotado", is_active: true, stock: 0, price: 10, ...box },
  { id: "sin-caja", is_active: true, stock: 9, price: 10 },
  { id: "oculto", is_active: false, stock: 0, price: 10 },
] as Product[];

it.each([
  ["todos", ["bien", "bajo", "agotado", "sin-caja", "oculto"]],
  ["activos", ["bien", "bajo", "agotado", "sin-caja"]],
  ["inactivos", ["oculto"]],
  ["bajo-stock", ["bajo"]],
  ["agotados", ["agotado"]],
  ["sin-medidas", ["sin-caja"]],
] as const)("la vista %s muestra lo suyo", (view, ids) => {
  expect(productsInView(products, view).map(({ id }) => id)).toEqual(ids);
});

it("el resumen cuenta lo mismo que abre cada vista", () => {
  const summary = summarizeInventory(products);
  expect(summary.outOfStock).toHaveLength(1);
  expect(summary.value).toBe(200);
});

it("descarta vistas desconocidas de la dirección", () => {
  expect([isProductView("agotados"), isProductView("toString"), isProductView(null)]).toEqual([true, false, false]);
});
