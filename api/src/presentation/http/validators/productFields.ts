import Joi from "joi";

/** Campos de un producto, sin valores por defecto: al editar, lo omitido no se toca. */
const productFields = {
  name: Joi.string().required(),
  slug: Joi.string(),
  description: Joi.string().allow(""),
  short_description: Joi.string().allow(""),
  price: Joi.number().positive().required(),
  compare_at_price: Joi.number().positive().allow(null),
  category_id: Joi.string().guid({ version: ["uuidv4", "uuidv5"] }).allow(null),
  images: Joi.array().items(Joi.string().uri()),
  shape: Joi.string().valid("orgánico", "geométrico", "oversized", "clásico"),
  dimensions: Joi.string().allow(""),
  material: Joi.string().allow(""),
  weight: Joi.number().positive().allow(null),
  stock: Joi.number().integer().min(0),
  is_featured: Joi.boolean(),
  is_active: Joi.boolean(),
};

export = productFields;
