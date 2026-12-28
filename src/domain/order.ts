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
  created_at: string;
};

export type CreateOrderInput = {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_department?: string;
  shipping_notes?: string;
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
