import { isDispatched, type OrderRow } from "../domain/order";
import type { OrderNotification } from "../domain/paymentEmailOutbox";
import { errorSummary } from "./errorSummary";
import type {
  OrderRepository,
  PaymentEmailOutboxRepository,
} from "./ports/repositories";
import type { PaymentNotifier } from "./ports/services";

const BATCH_SIZE = 10;
const CLAIM_LEASE_SECONDS = 300;

export class PaymentEmailOutboxService {
  constructor(
    private readonly outbox: PaymentEmailOutboxRepository,
    private readonly orders: OrderRepository,
    private readonly notifier: PaymentNotifier,
  ) {}

  async processPending(): Promise<void> {
    const events = await this.outbox.claimPending(
      BATCH_SIZE,
      CLAIM_LEASE_SECONDS,
    );

    for (const event of events) {
      try {
        const order = await this.orders.findById(event.order_id);
        if (!order) {
          throw new Error("No se encontró el pedido de la notificación.");
        }
        if (event.event_type === "order_shipped" && !isDispatched(order)) {
          // Se corrigió el estado mientras el aviso esperaba o se reintentaba.
          await this.outbox.discard(event.id);
          continue;
        }
        await this.send(event.event_type, order);
        await this.outbox.markSent(event.id);
      } catch (error) {
        await this.outbox.scheduleRetry(event);
        console.error("Falló el envío de una notificación.", {
          outboxId: event.id,
          eventType: event.event_type,
          error: errorSummary(error),
        });
      }
    }
  }

  private send(type: OrderNotification, order: OrderRow): Promise<void> {
    switch (type) {
      case "payment_approved":
        return this.notifier.sendPaymentApproved(order);
      case "order_shipped":
        return this.notifier.sendOrderShipped(order);
      case "sale_alert":
        return this.notifier.sendSaleAlert(order);
    }
  }
}
