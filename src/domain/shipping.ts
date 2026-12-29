// Alineado con api/src/domain/shipping.ts.

export type ShippingRate = {
  department: string;
  /** En pesos y por pedido. null = no hay cobertura; 0 = envío gratis. */
  cost: number | null;
  updated_at: string;
};

/**
 * Lee una tarifa escrita a mano: vacía = sin cobertura (null). Devuelve
 * undefined si no es un valor en pesos, para no guardar algo distinto.
 */
export function parseShippingCost(text: string): number | null | undefined {
  const value = text.trim();
  if (!value) return null;
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(value)) return undefined;
  const cost = Number(value.replaceAll(".", ""));
  return cost <= 10_000_000 ? cost : undefined;
}
