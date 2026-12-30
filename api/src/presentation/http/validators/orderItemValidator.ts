import Joi, { type ObjectSchema } from "joi";
import type { OrderLineItemInput } from "../../../domain/order";

const orderItemSchema: ObjectSchema<OrderLineItemInput> =
  Joi.object<OrderLineItemInput>({
    product_id: Joi.string()
      .guid({ version: ["uuidv4", "uuidv5"] })
      .required(),
    quantity: Joi.number().integer().min(1).required(),
  });

export = orderItemSchema;
