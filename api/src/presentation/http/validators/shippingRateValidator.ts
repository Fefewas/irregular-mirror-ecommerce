import Joi, { type ObjectSchema } from "joi";
import type { UpdateShippingRateInput } from "../../../domain/shipping";

const shippingRateSchema: ObjectSchema<UpdateShippingRateInput> =
  Joi.object<UpdateShippingRateInput>({
    cost: Joi.number().integer().min(0).max(10_000_000).allow(null).required(),
  });

export = shippingRateSchema;
