import type { SupabaseClient } from "@supabase/supabase-js";
import type { PaymentEmailOutboxRepository } from "../../application/ports/repositories";
import type { Database } from "./database.types";
import {
  retryDelaySeconds,
  type PaymentEmailOutboxRow,
} from "../../domain/paymentEmailOutbox";

export class SupabasePaymentEmailOutboxRepository implements PaymentEmailOutboxRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async claimPending(
    limit: number,
    leaseSeconds: number,
  ): Promise<PaymentEmailOutboxRow[]> {
    const { data, error } = await this.supabase.rpc("claim_payment_email_outbox", {
      p_limit: limit,
      p_lease_seconds: leaseSeconds,
    });
    if (error) throw error;
    return data;
  }

  async markSent(id: string): Promise<void> {
    const { data, error } = await this.supabase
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

  async discard(id: string): Promise<void> {
    const { error } = await this.supabase
      .from("payment_email_outbox")
      .delete()
      .eq("id", id)
      .eq("status", "processing");
    if (error) throw error;
  }

  async scheduleRetry(event: PaymentEmailOutboxRow): Promise<void> {
    const delaySeconds = retryDelaySeconds(event.attempts);
    const nextAttemptAt = new Date(
      Date.now() + delaySeconds * 1000,
    ).toISOString();
    const { data, error } = await this.supabase
      .from("payment_email_outbox")
      .update({
        status: "pending",
        next_attempt_at: nextAttemptAt,
        locked_until: null,
        last_error: "No fue posible enviar la notificación.",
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
