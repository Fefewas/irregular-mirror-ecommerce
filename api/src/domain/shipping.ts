import type { ProductRow } from "./catalog";
import { conflict } from "./errors";
import type { OrderLineItemInput } from "./order";

/** Trayectos de Servientrega. */
export const SHIPPING_ZONES = [
  "urbano",
  "zonal",
  "capital",
  "nacional",
  "territorial",
  "especial",
] as const;

export type ShippingZoneName = (typeof SHIPPING_ZONES)[number];

export type ShippingRateRow = {
  department: string;
  /** null = no hay cobertura. */
  zone: ShippingZoneName | null;
  updated_at: string;
};

/** Tarifas en pesos de un trayecto. */
export type ShippingZoneRow = {
  zone: ShippingZoneName;
  first_kg: number;
  extra_kg: number;
  /** null (los dos) = el trayecto no admite cajas pesadas. */
  heavy_min: number | null;
  heavy_per_kg: number | null;
};

export type ShippingSettings = {
  /** Hasta este peso se cobra por kilo inicial y adicional. */
  light_max_kg: number;
  /** Kilos que se cobran por metro cúbico. */
  light_factor: number;
  heavy_factor: number;
  /** Sobre el precio del producto, que es el valor declarado. */
  insurance_pct: number;
  light_insurance_min: number;
  heavy_insurance_min: number;
  packing_cost: number;
  /** Negativo = la tienda asume esa parte; -100 = envío gratis. */
  margin_pct: number;
  /** El total se redondea hacia arriba a este múltiplo. */
  rounding: number;
  max_side_cm: number;
  max_weight_kg: number;
};

export type UpdateShippingRateInput = Pick<ShippingRateRow, "zone">;
export type UpdateShippingZoneInput = Omit<ShippingZoneRow, "zone">;

export type ShippingQuoteInput = {
  department: string;
  items: OrderLineItemInput[];
};

export type ShippableProduct = Pick<
  ProductRow,
  | "name"
  | "price"
  | "package_length_cm"
  | "package_width_cm"
  | "package_height_cm"
  | "package_weight_kg"
>;

export function shippingUnavailable() {
  return conflict(
    "SHIPPING_UNAVAILABLE",
    "Todavía no hacemos envíos a ese departamento.",
  );
}

/** Redondea hacia arriba sin que un residuo decimal (6,0000000001) sume otra unidad. */
function roundUp(value: number): number {
  return Math.ceil(Number(value.toFixed(6)));
}

/** Costo de enviar una unidad en su propia caja, sin margen ni redondeo. */
function boxCost(
  product: ShippableProduct,
  zone: ShippingZoneRow,
  settings: ShippingSettings,
): number {
  const {
    package_length_cm: length,
    package_width_cm: width,
    package_height_cm: height,
    package_weight_kg: weight,
  } = product;
  if (!length || !width || !height || !weight) {
    throw conflict(
      "PACKAGE_DATA_MISSING",
      `No podemos calcular en línea el envío de ${product.name}. Escríbenos y lo cotizamos.`,
    );
  }
  const tooLarge = conflict(
    "PACKAGE_TOO_LARGE",
    `${product.name} es demasiado grande para enviarlo a ese destino. Escríbenos y buscamos una opción.`,
  );
  if (
    Math.max(length, width, height) > settings.max_side_cm ||
    weight > settings.max_weight_kg
  ) {
    throw tooLarge;
  }

  // Se cobra el mayor entre el peso real y el que resulta del volumen.
  const billedKg = (factor: number) =>
    roundUp(Math.max(weight, (length * width * height * factor) / 1_000_000));
  const insurance = (minimum: number) =>
    Math.max((product.price * settings.insurance_pct) / 100, minimum);

  const lightKg = billedKg(settings.light_factor);
  if (lightKg <= settings.light_max_kg) {
    return (
      zone.first_kg +
      zone.extra_kg * (lightKg - 1) +
      insurance(settings.light_insurance_min) +
      settings.packing_cost
    );
  }
  if (zone.heavy_min === null || zone.heavy_per_kg === null) throw tooLarge;
  return (
    Math.max(
      zone.heavy_min,
      billedKg(settings.heavy_factor) * zone.heavy_per_kg,
    ) +
    insurance(settings.heavy_insurance_min) +
    settings.packing_cost
  );
}

/** Costo de envío del pedido, en pesos: cada unidad viaja en su propia caja. */
export function quoteShipping(
  lines: { product: ShippableProduct; quantity: number }[],
  zone: ShippingZoneRow,
  settings: ShippingSettings,
): number {
  const cost = lines.reduce(
    (sum, { product, quantity }) =>
      sum + boxCost(product, zone, settings) * quantity,
    0,
  );
  const charged = cost * (1 + settings.margin_pct / 100);
  return roundUp(charged / settings.rounding) * settings.rounding;
}

/** Lo que vio el cliente solo se compara; se cobra lo calculado. */
export function assertExpectedShippingCost(
  cost: number,
  expectedCost: number,
): void {
  if (cost !== expectedCost) {
    throw conflict(
      "SHIPPING_COST_CHANGED",
      "El costo de envío cambió. Revisa el nuevo total antes de pagar.",
    );
  }
}
