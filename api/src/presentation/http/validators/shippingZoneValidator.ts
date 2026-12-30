import Joi, { type ObjectSchema } from "joi";
import {
  SHIPPING_ZONES,
  type ShippingZoneName,
  type UpdateShippingZoneInput,
} from "../../../domain/shipping";

const pesos = Joi.number().integer().min(0).max(10_000_000);

export const shippingZoneSchema: ObjectSchema<UpdateShippingZoneInput> =
  Joi.object<UpdateShippingZoneInput>({
    first_kg: pesos.required(),
    extra_kg: pesos.required(),
    heavy_min: pesos.allow(null).required(),
    // Las dos tarifas de caja pesada van juntas: ambas con valor o ambas vacías.
    heavy_per_kg: Joi.when("heavy_min", {
      is: null,
      then: Joi.valid(null).required(),
      otherwise: pesos.required(),
    }),
  });

export const zoneParamSchema: ObjectSchema<{ zone: ShippingZoneName }> =
  Joi.object<{ zone: ShippingZoneName }>({
    zone: Joi.string()
      .valid(...SHIPPING_ZONES)
      .required(),
  });
