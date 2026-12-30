export type PaymentEmailOutboxStatus = "pending" | "processing" | "sent";

export type OrderNotification =
  | "payment_approved"
  | "order_shipped"
  | "sale_alert";

export type PaymentEmailOutboxRow = {
  id: string;
  order_id: string;
  event_type: OrderNotification;
  status: PaymentEmailOutboxStatus;
  attempts: number;
  next_attempt_at: string;
  locked_until: string | null;
  sent_at: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
};

/** Espera exponencial entre reintentos: 60 s, 120 s, 240 s… con tope de 1 h. */
export function retryDelaySeconds(attempts: number): number {
  return Math.min(60 * 2 ** Math.min(Math.max(attempts - 1, 0), 10), 3600);
}
