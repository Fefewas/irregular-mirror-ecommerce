import type { RequestHandler } from "express";
import type { PaymentStatusService } from "../../../application/paymentStatusService";
import { invalidRequest } from "../../../domain/errors";
import { sendError } from "../errorResponse";

const TRANSACTION_ID = /^[A-Za-z0-9_-]{1,100}$/;

export function createPaymentController(payments: PaymentStatusService) {
  const getTransaction: RequestHandler = async (req, res, next) => {
    const id = req.params.id;
    if (typeof id !== "string" || !TRANSACTION_ID.test(id)) {
      sendError(
        res,
        invalidRequest("INVALID_ID", "Id de transacción invalido."),
      );
      return;
    }

    try {
      const data = await payments.getStatus(id);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

  return { getTransaction };
}
