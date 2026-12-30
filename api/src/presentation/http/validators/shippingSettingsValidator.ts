import Joi, { type ObjectSchema } from "joi";
import type { ShippingSettings } from "../../../domain/shipping";

const pesos = Joi.number().integer().min(0).max(10_000_000).required();
const factor = Joi.number().positive().max(10_000).required();

const shippingSettingsSchema: ObjectSchema<ShippingSettings> =
  Joi.object<ShippingSettings>({
    light_max_kg: Joi.number().integer().min(1).max(1000).required(),
    light_factor: factor,
    heavy_factor: factor,
    insurance_pct: Joi.number().min(0).max(100).required(),
    light_insurance_min: pesos,
    heavy_insurance_min: pesos,
    packing_cost: pesos,
    margin_pct: Joi.number().min(-100).max(100).required(),
    rounding: Joi.number().integer().min(1).max(100_000).required(),
    max_side_cm: Joi.number().positive().max(10_000).required(),
    max_weight_kg: Joi.number().positive().max(10_000).required(),
  });

export = shippingSettingsSchema;
