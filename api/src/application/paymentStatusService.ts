import type { PaymentGateway } from "./ports/services";

export class PaymentStatusService {
  constructor(private readonly gateway: PaymentGateway) {}

  /** Solo para informar al cliente: el pedido lo actualiza el webhook. */
  async getStatus(transactionId: string) {
    const { reference, status } =
      await this.gateway.getTransaction(transactionId);
    return { reference, status: status.toUpperCase() };
  }
}
