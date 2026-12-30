// Alineado con api/src/domain/order.ts.

export const ORDER_STATUSES = [
  "pendiente",
  "pagado",
  "enviado",
  "entregado",
  "cancelado",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type OrderLineItem = {
  product_id: string;
  product_name: string;
  quantity: number;
  price: number;
  image_url: string | null;
};

export type Order = {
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
  /** El pago se aprobó pero no había existencias suficientes. */
  stock_shortage?: boolean;
  /** Vacíos hasta ejecutar la migración 20261231_order_fulfillment.sql. */
  carrier?: string | null;
  tracking_number?: string | null;
  shipped_at?: string | null;
  /** Nota interna: el cliente nunca la ve. */
  admin_notes?: string | null;
  subtotal: number;
  shipping_cost: number;
  total: number;
  /** Los pedidos anteriores al cobro de envío no lo tienen. */
  data_policy_accepted_at?: string | null;
  created_at: string;
};

export type CreateOrderInput = {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_department: string;
  shipping_notes?: string;
  /** Costo de envío que vio el cliente; la API lo compara con el vigente. */
  expected_shipping_cost: number;
  /** Subtotal que vio el cliente; la API lo compara con los precios vigentes. */
  expected_subtotal: number;
  accepts_data_policy: boolean;
  /** Versión de la política que vio el cliente. */
  data_policy_version: string;
  items: { product_id: string; quantity: number }[];
};

/** Transportadora y guía con las que se despacha. null borra la anterior. */
export type OrderShipment = {
  carrier: string | null;
  tracking_number: string | null;
};

/** Lo que se edita sin cambiar el estado. null borra; lo omitido no se toca. */
export type OrderDetailsInput = {
  carrier?: string | null;
  tracking_number?: string | null;
  admin_notes?: string | null;
};

export type ShippingDetails = Omit<CreateOrderInput, "items">;

export type CreateOrderResult = {
  order: Order;
  wompi: {
    publicKey: string;
    currency: "COP";
    amountInCents: number;
    reference: string;
    integritySignature: string;
  };
};

export type OrderStep = "confirm-payment" | "ship" | "deliver";

/** Lo que sigue en el camino normal del pedido. null = ya terminó. */
export function nextStep(status: OrderStatus): OrderStep | null {
  switch (status) {
    case "pendiente":
      return "confirm-payment";
    case "pagado":
      return "ship";
    case "enviado":
      return "deliver";
    default:
      return null;
  }
}

/** Fecha local como AAAA-MM-DD, igual que la entrega un campo de fecha. */
export function localDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export type OrderFilter = {
  search: string;
  /** AAAA-MM-DD, inclusive. Vacío = sin límite. */
  from: string;
  to: string;
  onlyShortage: boolean;
};

export function filterOrders(orders: Order[], filter: OrderFilter): Order[] {
  const search = filter.search.toLowerCase().trim();
  // «300 555» también debe encontrar «+57 3005550101».
  const digits = /^[\d\s()+-]+$/.test(search) ? search.replace(/\D/g, "") : "";

  return orders.filter((order) => {
    const day = localDay(new Date(order.created_at));
    if (filter.from && day < filter.from) return false;
    if (filter.to && day > filter.to) return false;
    if (filter.onlyShortage && !order.stock_shortage) return false;
    return (
      !search ||
      [
        order.order_number,
        order.customer_name,
        order.customer_email,
        order.tracking_number,
      ].some((text) => text?.toLowerCase().includes(search)) ||
      (digits !== "" && order.customer_phone.replace(/\D/g, "").includes(digits))
    );
  });
}

export function isDispatched(status: OrderStatus): boolean {
  return status === "enviado" || status === "entregado";
}

const SOLD: OrderStatus[] = ["pagado", "enviado", "entregado"];

/** Cifras del panel. El mes es el de creación del pedido, en hora local. */
export function summarizeOrders(orders: Order[], now: Date) {
  const salesOf = (month: Date) =>
    orders
      .filter(
        (order) =>
          SOLD.includes(order.status) &&
          localDay(new Date(order.created_at)).slice(0, 7) ===
            localDay(month).slice(0, 7),
      )
      .reduce((total, order) => total + order.total, 0);
  const paid = orders.filter((order) => order.status === "pagado");

  return {
    toShip: paid.length,
    /** Pagados que no se pueden despachar completos. */
    shortage: paid.filter((order) => order.stock_shortage).length,
    unpaid: orders.filter((order) => order.status === "pendiente").length,
    monthlySales: salesOf(now),
    previousMonthSales: salesOf(
      new Date(now.getFullYear(), now.getMonth() - 1, 1),
    ),
  };
}

export type TopProduct = { id: string; name: string; units: number };

/** Los productos con más unidades vendidas desde una fecha. */
export function topProducts(
  orders: Order[],
  since: Date,
  limit: number,
): TopProduct[] {
  const products = new Map<string, TopProduct>();
  for (const order of orders) {
    if (!SOLD.includes(order.status) || new Date(order.created_at) < since) {
      continue;
    }
    for (const item of order.items) {
      const units = products.get(item.product_id)?.units ?? 0;
      products.set(item.product_id, {
        id: item.product_id,
        name: item.product_name,
        units: units + item.quantity,
      });
    }
  }
  return [...products.values()]
    .sort((a, b) => b.units - a.units)
    .slice(0, limit);
}
