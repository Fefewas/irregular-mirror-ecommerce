import express from "express";
import type { RequestHandler } from "express";
import type { createShippingController } from "../controllers/shippingController";
import validate = require("../middlewares/validate");
import departmentParamSchema = require("../validators/departmentParamValidator");
import shippingRateSchema = require("../validators/shippingRateValidator");

export function createShippingRateRoutes(
  controller: ReturnType<typeof createShippingController>,
  auth: RequestHandler,
) {
  const router = express.Router();

  router.get("/", controller.getAll);
  router.put(
    "/:department",
    auth,
    validate(departmentParamSchema, "params"),
    validate(shippingRateSchema),
    controller.update,
  );

  return router;
}
