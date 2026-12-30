import Joi, { type ObjectSchema } from "joi";
import {
  SHIPPING_ZONES,
  type UpdateShippingRateInput,
} from "../../../domain/shipping";

const shippingRateSchema: ObjectSchema<UpdateShippingRateInput> =
  Joi.object<UpdateShippingRateInput>({
    zone: Joi.string()
      .valid(...SHIPPING_ZONES)
      .allow(null)
      .required(),
  });

export = shippingRateSchema;
