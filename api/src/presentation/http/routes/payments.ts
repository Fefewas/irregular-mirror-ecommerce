import express from "express";
import type { createPaymentController } from "../controllers/paymentController";
import { paymentStatusLimiter } from "../middlewares/rateLimit";

export function createPaymentRoutes(
  controller: ReturnType<typeof createPaymentController>,
) {
  const router = express.Router();

  router.get(
    "/transactions/:id",
    paymentStatusLimiter(),
    controller.getTransaction,
  );

  return router;
}
