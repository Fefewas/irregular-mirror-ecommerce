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
