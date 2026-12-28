import express from "express";
import type { createPaymentController } from "../controllers/paymentController";

export function createPaymentRoutes(
  controller: ReturnType<typeof createPaymentController>,
) {
  const router = express.Router();

  router.get("/transactions/:id", controller.getTransaction);

  return router;
}
