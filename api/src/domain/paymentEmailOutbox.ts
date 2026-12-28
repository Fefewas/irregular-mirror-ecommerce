export type PaymentEmailOutboxStatus = "pending" | "processing" | "sent";

export type PaymentEmailOutboxRow = {
  id: string;
  order_id: string;
  event_type: "payment_approved";
  status: PaymentEmailOutboxStatus;
  attempts: number;
  next_attempt_at: string;
  locked_until: string | null;
  sent_at: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
};
