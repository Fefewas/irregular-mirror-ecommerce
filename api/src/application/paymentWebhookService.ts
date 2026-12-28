import { DomainError } from "../domain/errors";
import { toCents } from "../domain/order";
import {
  isSupportedTransactionStatus,
  type PaymentWebhookPayload,
} from "../domain/payment";
import { safeCause } from "./errorSummary";
import type { PaymentEmailOutboxService } from "./paymentEmailOutboxService";
import type { OrderRepository } from "./ports/repositories";
import type { PaymentGateway } from "./ports/services";

export class PaymentWebhookService {
  constructor(
    private readonly gateway: PaymentGateway,
    private readonly orders: OrderRepository,
    private readonly notifications: PaymentEmailOutboxService,
  ) {}

  async processWebhook(payload: PaymentWebhookPayload): Promise<void> {
    if (!this.gateway.verifySignature(payload)) {
      throw new DomainError(
        401,
        "WOMPI_SIGNATURE_INVALID",
        "Firma del evento de pago inválida.",
      );
    }

    if (payload.event !== "transaction.updated") return;

    const eventTransaction = payload.data.transaction;
    if (
      typeof eventTransaction !== "object" ||
      eventTransaction === null ||
      !("id" in eventTransaction) ||
      typeof eventTransaction.id !== "string" ||
      !eventTransaction.id
    ) {
      throw new DomainError(
        400,
        "WOMPI_EVENT_INVALID",
        "El evento de pago no contiene una transacción válida.",
      );
    }

    const transaction = await this.gateway.getTransaction(eventTransaction.id);
    if (transaction.id !== eventTransaction.id) {
      throw new DomainError(
        502,
        "WOMPI_TRANSACTION_MISMATCH",
        "La transacción consultada no coincide con el evento.",
      );
    }

    const order = await this.findOrder(transaction.reference);
    if (
      transaction.currency.toUpperCase() !== "COP" ||
      transaction.amount_in_cents !== toCents(order.total)
    ) {
      throw new DomainError(
        409,
        "WOMPI_AMOUNT_MISMATCH",
        "El valor de la transacción no coincide con el pedido.",
      );
    }

    const status = transaction.status.toUpperCase();
    if (!isSupportedTransactionStatus(status)) {
      console.warn("Wompi devolvió un estado de transacción no soportado.", {
        status,
      });
      return;
    }

    if (order.payment_status !== "approved") {
      try {
        await this.orders.applyWompiPayment(
          order.id,
          transaction.id,
          status.toLowerCase(),
        );
      } catch (error) {
        throw new DomainError(
          500,
          "ORDER_PAYMENT_UPDATE_FAILED",
          "No fue posible actualizar el estado del pedido.",
          safeCause("Order payment update", error),
        );
      }
    }
    await this.processPendingEmails();
  }

  private async findOrder(reference: string) {
    let order;
    try {
      order = await this.orders.findByOrderNumber(reference);
    } catch (error) {
      throw new DomainError(
        500,
        "ORDER_LOOKUP_FAILED",
        "No fue posible validar el pedido asociado al pago.",
        safeCause("Order lookup", error),
      );
    }
    if (!order) {
      throw new DomainError(
        404,
        "ORDER_NOT_FOUND",
        "No se encontró el pedido asociado al pago.",
      );
    }
    return order;
  }

  private async processPendingEmails(): Promise<void> {
    try {
      await this.notifications.processPending();
    } catch (error) {
      throw new DomainError(
        500,
        "PAYMENT_NOTIFICATION_QUEUE_FAILED",
        "No fue posible procesar la notificación del pago.",
        safeCause("Payment notification queue", error),
      );
    }
  }
}
