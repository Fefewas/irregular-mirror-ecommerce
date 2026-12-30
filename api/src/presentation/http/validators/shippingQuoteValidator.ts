import Joi, { type ObjectSchema } from "joi";
import type { ShippingQuoteInput } from "../../../domain/shipping";
import orderItemSchema = require("./orderItemValidator");

const shippingQuoteSchema: ObjectSchema<ShippingQuoteInput> =
  Joi.object<ShippingQuoteInput>({
    department: Joi.string().trim().max(100).required(),
    items: Joi.array().items(orderItemSchema).min(1).max(100).required(),
  });

export = shippingQuoteSchema;
