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
        await this.notifier.sendPaymentApproved(order);
        await this.outbox.markSent(event.id);
      } catch (error) {
        await this.outbox.scheduleRetry(event);
        console.error("Falló el envío de una notificación de pago.", {
          outboxId: event.id,
          error: errorSummary(error),
        });
      }
    }
  }
}
