import supabase = require("../config/supabase");
import type { PaymentEmailOutboxRow } from "../types/paymentEmailOutbox";

class PaymentEmailOutboxRepository {
  async claimPending(
    limit: number,
    leaseSeconds: number,
  ): Promise<PaymentEmailOutboxRow[]> {
    const { data, error } = await supabase.rpc("claim_payment_email_outbox", {
      p_limit: limit,
      p_lease_seconds: leaseSeconds,
    });
    if (error) throw error;
    return data;
  }

  async markSent(id: string): Promise<void> {
    const { data, error } = await supabase
      .from("payment_email_outbox")
      .update({
        status: "sent",
        sent_at: new Date().toISOString(),
        locked_until: null,
        last_error: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("status", "processing")
      .select("id")
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      throw new Error("No se pudo confirmar el envío de la notificación.");
    }
  }

  async scheduleRetry(event: PaymentEmailOutboxRow): Promise<void> {
    const delaySeconds = Math.min(
      60 * 2 ** Math.min(Math.max(event.attempts - 1, 0), 10),
      3600,
    );
    const nextAttemptAt = new Date(
      Date.now() + delaySeconds * 1000,
    ).toISOString();
    const { data, error } = await supabase
      .from("payment_email_outbox")
      .update({
        status: "pending",
        next_attempt_at: nextAttemptAt,
        locked_until: null,
        last_error: "No fue posible enviar la notificación de pago.",
        updated_at: new Date().toISOString(),
      })
      .eq("id", event.id)
      .eq("status", "processing")
      .select("id")
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      throw new Error("No se pudo programar el reintento de la notificación.");
    }
  }
}

export = new PaymentEmailOutboxRepository();
