import Joi, { type ObjectSchema } from "joi";
import type { UpdateOrderDetailsInput } from "../../../domain/order";

/** null borra el dato; lo omitido no se toca. */
const text = (max: number) => Joi.string().trim().max(max).allow(null);

const orderDetailsSchema: ObjectSchema<UpdateOrderDetailsInput> =
  Joi.object<UpdateOrderDetailsInput>({
    carrier: text(60),
    tracking_number: text(60),
    admin_notes: text(2000),
  }).min(1);

export = orderDetailsSchema;
