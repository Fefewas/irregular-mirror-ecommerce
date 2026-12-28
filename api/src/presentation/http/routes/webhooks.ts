import express from "express";
import type { createWebhookController } from "../controllers/webhookController";
import validate = require("../middlewares/validate");
import wompiWebhookSchema = require("../validators/wompiWebhookValidator");

export function createWebhookRoutes(controller: ReturnType<typeof createWebhookController>) {
  const router = express.Router();

  router.post("/wompi", validate(wompiWebhookSchema), controller.wompi);

  return router;
}
