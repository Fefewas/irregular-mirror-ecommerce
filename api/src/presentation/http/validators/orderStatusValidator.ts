import Joi, { type ObjectSchema } from "joi";
import type { UpdateOrderStatusInput } from "../../../domain/order";

/** La guía solo tiene sentido al despachar. null borra la anterior. */
const shipmentField = (max: number) =>
  Joi.when("status", {
    is: "enviado",
    then: Joi.string().trim().max(max).allow(null),
    otherwise: Joi.forbidden(),
  });

const orderStatusSchema: ObjectSchema<UpdateOrderStatusInput> =
  Joi.object<UpdateOrderStatusInput>({
    status: Joi.string()
      .valid("pendiente", "pagado", "enviado", "entregado", "cancelado")
      .required(),
    carrier: shipmentField(60),
    tracking_number: shipmentField(60),
  });

export = orderStatusSchema;
