import Joi, { type ObjectSchema } from "joi";
import type { ProductFilters } from "../../../domain/catalog";

const productFiltersSchema: ObjectSchema<ProductFilters> =
  Joi.object<ProductFilters>({
    category: Joi.string(),
    shape: Joi.string().valid(
      "orgánico",
      "geométrico",
      "oversized",
      "clásico",
    ),
    sort: Joi.string().valid("price_asc", "price_desc", "newest"),
    featured: Joi.boolean(),
    active: Joi.boolean(),
  });

export = productFiltersSchema;
