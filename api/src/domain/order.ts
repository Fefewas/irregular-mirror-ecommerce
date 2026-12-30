import type { ProductWithCategory } from "./catalog";
import { conflict, DomainError } from "./errors";

/**
 * Versión de la política de datos que acepta el cliente. Debe coincidir con
 * `dataPolicyDate` en src/presentation/content/store.ts del frontend.
 */
export const DATA_POLICY_VERSION = "2026-12-30";

export type OrderStatus =
  | "pendiente"
  | "pagado"
  | "enviado"
  | "entregado"
  | "cancelado";

export function isDispatched(order: { status: OrderStatus }): boolean {
  return order.status === "enviado" || order.status === "entregado";
}

export type OrderLineItemInput = {
  product_id: string;
  quantity: number;
};

export type CreateOrderInput = {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_department: string;
  shipping_notes?: string;
  /** Costo de envío que vio el cliente: solo se compara, nunca se cobra. */
  expected_shipping_cost: number;
  /**
   * Subtotal que vio el cliente: solo se compara, nunca se cobra. Una tienda
   * abierta desde antes de este campo no lo envía y debe recargarse.
   */
  expected_subtotal?: number;
  accepts_data_policy: true;
  /** Versión de la política que vio el cliente. */
  data_policy_version: string;
  items: OrderLineItemInput[];
};

export type OrderLineItem = {
  product_id: string;
  product_name: string;
  quantity: number;
  price: number;
  image_url: string | null;
};

export type OrderRow = {
  id: string;
  order_number: string;
  status: OrderStatus;
  payment_status: string;
  payment_reference: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_department: string | null;
  shipping_notes: string | null;
  items: OrderLineItem[];
  subtotal: number;
  shipping_cost: number;
  total: number;
  created_at: string;
  stock_shortage?: boolean;
  carrier?: string | null;
  tracking_number?: string | null;
  /** La pone la base de datos al pasar a «enviado». */
  shipped_at?: string | null;
  /** Solo para el administrador. */
  admin_notes?: string | null;
  data_policy_accepted_at?: string | null;
  data_policy_version?: string | null;
};

export type OrderInsert = {
  id?: string;
  order_number: string;
  status: OrderStatus;
  payment_status: string;
  payment_reference?: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_department?: string | null;
  shipping_notes?: string | null;
  items: OrderLineItem[];
  subtotal: number;
  shipping_cost: number;
  total: number;
  created_at?: string;
  carrier?: string | null;
  tracking_number?: string | null;
  admin_notes?: string | null;
  data_policy_accepted_at?: string | null;
  data_policy_version?: string | null;
};

export type OrderUpdate = Partial<Omit<OrderInsert, "id" | "order_number">>;

export type OrderPaymentUpdate = Pick<
  OrderInsert,
  "payment_reference" | "payment_status" | "status"
>;

/** Transportadora y guía con las que se despacha. null borra la anterior. */
export type OrderShipment = {
  carrier?: string | null;
  tracking_number?: string | null;
};

export type UpdateOrderStatusInput = OrderShipment & {
  status: OrderStatus;
};

/** Datos que el administrador edita sin cambiar el estado. */
export type UpdateOrderDetailsInput = Partial<
  Pick<OrderRow, "carrier" | "tracking_number" | "admin_notes">
>;

export type CreateOrderResult = {
  order: OrderRow;
  wompi: {
    publicKey: string;
    currency: "COP";
    amountInCents: number;
    reference: string;
    integritySignature: string;
  };
};

function productNotFound(): DomainError {
  return new DomainError(
    404,
    "PRODUCT_NOT_FOUND",
    "Uno de los productos del pedido ya no existe.",
  );
}

/** La autorización solo vale para el texto que el cliente tuvo a la vista. */
export function assertCurrentDataPolicy(version: string): void {
  if (version !== DATA_POLICY_VERSION) {
    throw conflict(
      "DATA_POLICY_CHANGED",
      "La política de datos cambió. Recarga la página y revísala antes de pagar.",
    );
  }
}

/** Suma las cantidades de líneas repetidas del mismo producto. */
export function quantitiesByProduct(
  items: OrderLineItemInput[],
): Map<string, number> {
  const quantities = new Map<string, number>();
  for (const item of items) {
    quantities.set(
      item.product_id,
      (quantities.get(item.product_id) ?? 0) + item.quantity,
    );
  }
  return quantities;
}

export function assertOrderable(
  quantities: Map<string, number>,
  productsById: Map<string, ProductWithCategory>,
): void {
  for (const [productId, quantity] of quantities) {
    const product = productsById.get(productId);
    if (!product) throw productNotFound();
    if (!product.is_active || product.is_deleted) {
      throw new DomainError(
        409,
        "PRODUCT_UNAVAILABLE",
        `${product.name} no está disponible.`,
      );
    }
    if (product.stock < quantity) {
      throw new DomainError(
        409,
        "INSUFFICIENT_STOCK",
        `Stock insuficiente para ${product.name}.`,
      );
    }
  }
}

/** Los precios salen siempre del catálogo, nunca del cliente. */
export function priceOrderLines(
  items: OrderLineItemInput[],
  productsById: Map<string, ProductWithCategory>,
): { lines: OrderLineItem[]; subtotal: number } {
  let subtotal = 0;
  const lines = items.map((item) => {
    const product = productsById.get(item.product_id);
    if (!product) throw productNotFound();

    subtotal += product.price * item.quantity;
    return {
      product_id: product.id,
      product_name: product.name,
      quantity: item.quantity,
      price: product.price,
      image_url: product.images[0] ?? null,
    };
  });
  return { lines, subtotal };
}

/** El carrito guarda precios del momento en que se agregó cada producto. */
export function assertExpectedSubtotal(
  subtotal: number,
  expectedSubtotal: number | undefined,
): void {
  if (expectedSubtotal === undefined) {
    throw conflict(
      "STORE_OUTDATED",
      "La tienda se actualizó. Recarga la página para continuar; tu carrito se conserva.",
    );
  }
  if (toCents(subtotal) !== toCents(expectedSubtotal)) {
    throw conflict(
      "PRODUCT_PRICE_CHANGED",
      "El precio de tu pedido cambió. Revisa el nuevo total antes de pagar.",
    );
  }
}

export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function formatOrderNumber(date: Date, suffix: string): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `IM-${year}${month}${day}-${suffix}`;
}
