import Joi, { type ObjectSchema } from "joi";
import type { CreateOrderInput, OrderLineItemInput } from "../../../domain/order";

const orderItemSchema: ObjectSchema<OrderLineItemInput> =
  Joi.object<OrderLineItemInput>({
    product_id: Joi.string()
      .guid({ version: ["uuidv4", "uuidv5"] })
      .required(),
    quantity: Joi.number().integer().min(1).required(),
  });

const orderSchema: ObjectSchema<CreateOrderInput> =
  Joi.object<CreateOrderInput>({
    customer_name: Joi.string().trim().min(2).max(100).required(),
    customer_email: Joi.string().trim().email().max(255).required(),
    customer_phone: Joi.string()
      .trim()
      .pattern(/^[0-9+\-\s()]{7,20}$/)
      .required(),
    shipping_address: Joi.string().trim().min(5).max(255).required(),
    shipping_city: Joi.string().trim().min(2).max(100).required(),
    shipping_department: Joi.string().trim().max(100).allow(""),
    shipping_notes: Joi.string().trim().max(500).allow(""),
    items: Joi.array().items(orderItemSchema).min(1).required(),
  });

export = orderSchema;
