import Joi, { type ObjectSchema } from "joi";
import type { UpdateOrderStatusInput } from "../types/orders";

const orderStatusSchema: ObjectSchema<UpdateOrderStatusInput> =
  Joi.object<UpdateOrderStatusInput>({
    status: Joi.string()
      .valid("pendiente", "pagado", "enviado", "entregado", "cancelado")
      .required(),
  });

export = orderStatusSchema;
