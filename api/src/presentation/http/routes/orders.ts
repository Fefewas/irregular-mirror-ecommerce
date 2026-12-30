import express from "express";
import type { RequestHandler } from "express";
import type { createOrderController } from "../controllers/orderController";
import validate = require("../middlewares/validate");
import orderSchema = require("../validators/orderValidator");
import orderDetailsSchema = require("../validators/orderDetailsValidator");
import orderStatusSchema = require("../validators/orderStatusValidator");

export function createOrderRoutes(controller: ReturnType<typeof createOrderController>, auth: RequestHandler) {
  const router = express.Router();

  router.post("/", validate(orderSchema), controller.create);
  router.get("/", auth, controller.getAll);
  router.get("/:id", auth, controller.getById);
  router.patch(
    "/:id/status",
    auth,
    validate(orderStatusSchema),
    controller.updateStatus,
  );

  router.patch(
    "/:id",
    auth,
    validate(orderDetailsSchema),
    controller.updateDetails,
  );

  return router;
}
