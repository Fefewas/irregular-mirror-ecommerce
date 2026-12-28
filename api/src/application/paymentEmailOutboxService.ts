import orderRepository = require("../repositories/orderRepository");
import paymentEmailOutboxRepository = require("../repositories/paymentEmailOutboxRepository");
import emailService = require("./emailService");

const BATCH_SIZE = 10;
const CLAIM_LEASE_SECONDS = 300;
const POLL_INTERVAL_MS = 30_000;

function errorSummary(error: unknown): { name: string; code?: string } {
  const name = error instanceof Error ? error.name : "UnknownError";
  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string" &&
    /^[A-Z0-9_]+$/.test(error.code)
      ? error.code
      : undefined;
  return code ? { name, code } : { name };
}

class PaymentEmailOutboxService {
  private poller: NodeJS.Timeout | undefined;

  async processPending(): Promise<void> {
    const events = await paymentEmailOutboxRepository.claimPending(
      BATCH_SIZE,
      CLAIM_LEASE_SECONDS,
    );

    for (const event of events) {
      try {
        const order = await orderRepository.findById(event.order_id);
        if (!order) {
          throw new Error("No se encontró el pedido de la notificación.");
        }
        await emailService.sendPaymentApproved(order);
        await paymentEmailOutboxRepository.markSent(event.id);
      } catch (error) {
        await paymentEmailOutboxRepository.scheduleRetry(event);
        console.error("Falló el envío de una notificación de pago.", {
          outboxId: event.id,
          error: errorSummary(error),
        });
      }
    }
  }

  start(): void {
    if (this.poller) return;

    const poll = (): void => {
      void this.processPending().catch((error: unknown) => {
        console.error(
          "Falló el procesamiento de la outbox de pagos.",
          errorSummary(error),
        );
      });
    };

    poll();
    this.poller = setInterval(poll, POLL_INTERVAL_MS);
    this.poller.unref();
  }
}

export = new PaymentEmailOutboxService();
