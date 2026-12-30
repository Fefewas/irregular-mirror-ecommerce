// Alineado con api/src/domain/shipping.ts. La fórmula vive solo en la API.
import type { Product } from "./catalog";

export type ShippingZoneName =
  | "urbano"
  | "zonal"
  | "capital"
  | "nacional"
  | "territorial"
  | "especial";

export type ShippingRate = {
  department: string;
  /** Trayecto de Servientrega. null = no hay cobertura. */
  zone: ShippingZoneName | null;
  updated_at: string;
};

/** Tarifas en pesos de un trayecto. */
export type ShippingZoneTariff = {
  first_kg: number;
  extra_kg: number;
  /** null (los dos) = el trayecto no admite cajas pesadas. */
  heavy_min: number | null;
  heavy_per_kg: number | null;
};

export type ShippingZone = ShippingZoneTariff & { zone: ShippingZoneName };

export type ShippingSettings = {
  light_max_kg: number;
  light_factor: number;
  heavy_factor: number;
  insurance_pct: number;
  light_insurance_min: number;
  heavy_insurance_min: number;
  packing_cost: number;
  margin_pct: number;
  rounding: number;
  max_side_cm: number;
  max_weight_kg: number;
};

export type ShippingConfig = {
  zones: ShippingZone[];
  settings: ShippingSettings;
};

export type ShippingQuoteInput = {
  department: string;
  items: { product_id: string; quantity: number }[];
};

/** Sin las cuatro medidas de la caja, el producto no se puede comprar en línea. */
export function hasPackageData(product: Product): boolean {
  return Boolean(
    product.package_length_cm &&
      product.package_width_cm &&
      product.package_height_cm &&
      product.package_weight_kg,
  );
}

/**
 * Lee pesos escritos a mano: vacío = null. Devuelve undefined si no es un
 * valor en pesos, para no guardar algo distinto («25.5» no es 255).
 */
export function parsePesos(text: string): number | null | undefined {
  const value = text.trim();
  if (!value) return null;
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(value)) return undefined;
  const amount = Number(value.replaceAll(".", ""));
  return amount <= 10_000_000 ? amount : undefined;
}

/** Lee un número con coma o punto decimal. undefined si no lo es. */
export function parseDecimal(text: string): number | undefined {
  const value = text.trim().replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(value) ? Number(value) : undefined;
}
