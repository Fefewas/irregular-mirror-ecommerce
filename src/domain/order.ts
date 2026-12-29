// Alineado con api/src/domain/order.ts.

export type OrderStatus =
  | "pendiente"
  | "pagado"
  | "enviado"
  | "entregado"
  | "cancelado";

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

const SOLD: OrderStatus[] = ["pagado", "enviado", "entregado"];

/** Cifras del panel. El mes es el de creación del pedido, en hora local. */
export function summarizeOrders(orders: Order[], now: Date) {
  const inThisMonth = (order: Order) => {
    const created = new Date(order.created_at);
    return (
      created.getFullYear() === now.getFullYear() &&
      created.getMonth() === now.getMonth()
    );
  };

  return {
    toShip: orders.filter((order) => order.status === "pagado").length,
    unpaid: orders.filter((order) => order.status === "pendiente").length,
    monthlySales: orders
      .filter((order) => SOLD.includes(order.status) && inThisMonth(order))
      .reduce((total, order) => total + order.total, 0),
  };
}
