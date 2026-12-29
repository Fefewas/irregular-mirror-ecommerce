import { conflict } from "./errors";

export type ShippingRateRow = {
  department: string;
  /** En pesos y por pedido. null = no hay cobertura; 0 = envío gratis. */
  cost: number | null;
  updated_at: string;
};

export type UpdateShippingRateInput = Pick<ShippingRateRow, "cost">;

/** La tarifa sale siempre de la base; lo que vio el cliente solo se compara. */
export function resolveShippingCost(
  rate: ShippingRateRow | null,
  expectedCost: number,
): number {
  if (!rate || rate.cost === null) {
    throw conflict(
      "SHIPPING_UNAVAILABLE",
      "Todavía no hacemos envíos a ese departamento.",
    );
  }
  if (rate.cost !== expectedCost) {
    throw conflict(
      "SHIPPING_COST_CHANGED",
      "El costo de envío cambió. Revisa el nuevo total antes de pagar.",
    );
  }
  return rate.cost;
}
