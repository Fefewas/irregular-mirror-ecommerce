import type { ProductWithCategory } from "./catalog";
import { DomainError } from "./errors";

export type OrderStatus =
  | "pendiente"
  | "pagado"
  | "enviado"
  | "entregado"
  | "cancelado";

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
  shipping_department?: string;
  shipping_notes?: string;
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
};

export type OrderUpdate = Partial<Omit<OrderInsert, "id" | "order_number">>;

export type OrderPaymentUpdate = Pick<
  OrderInsert,
  "payment_reference" | "payment_status" | "status"
>;

export type UpdateOrderStatusInput = {
  status: OrderStatus;
};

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

export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function formatOrderNumber(date: Date, suffix: string): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `IM-${year}${month}${day}-${suffix}`;
}
