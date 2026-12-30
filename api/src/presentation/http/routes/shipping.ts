import express from "express";
import type { RequestHandler } from "express";
import type { createShippingController } from "../controllers/shippingController";
import { shippingQuoteLimiter } from "../middlewares/rateLimit";
import validate = require("../middlewares/validate");
import departmentParamSchema = require("../validators/departmentParamValidator");
import shippingQuoteSchema = require("../validators/shippingQuoteValidator");
import shippingRateSchema = require("../validators/shippingRateValidator");
import shippingSettingsSchema = require("../validators/shippingSettingsValidator");
import {
  shippingZoneSchema,
  zoneParamSchema,
} from "../validators/shippingZoneValidator";

export function createShippingRoutes(
  controller: ReturnType<typeof createShippingController>,
  auth: RequestHandler,
) {
  const router = express.Router();

  router.get("/shipping-rates", controller.getAll);
  router.put(
    "/shipping-rates/:department",
    auth,
    validate(departmentParamSchema, "params"),
    validate(shippingRateSchema),
    controller.updateDepartment,
  );
  router.post(
    "/shipping-quote",
    shippingQuoteLimiter(),
    validate(shippingQuoteSchema),
    controller.quote,
  );
  router.get("/shipping-settings", auth, controller.getSettings);
  router.put(
    "/shipping-settings",
    auth,
    validate(shippingSettingsSchema),
    controller.updateSettings,
  );
  router.put(
    "/shipping-settings/zones/:zone",
    auth,
    validate(zoneParamSchema, "params"),
    validate(shippingZoneSchema),
    controller.updateZone,
  );

  return router;
}
