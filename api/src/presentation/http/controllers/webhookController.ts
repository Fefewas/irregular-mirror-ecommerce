import type { RequestHandler } from "express";
import type { PaymentWebhookPayload } from "../../../domain/payment";
import type { PaymentWebhookService } from "../../../application/paymentWebhookService";

export function createWebhookController(paymentWebhookService: PaymentWebhookService) {
  const wompi: RequestHandler<
    Record<string, string>,
    unknown,
    PaymentWebhookPayload
  > = async (req, res, next) => {
    try {
      await paymentWebhookService.processWebhook(req.body);
      res.sendStatus(200);
    } catch (error) {
      next(error);
    }
  };

  return { wompi };
}
