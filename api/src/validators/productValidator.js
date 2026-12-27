const Joi = require("joi");

module.exports = Joi.object({
  name: Joi.string().required(),

  slug: Joi.string(),

  description: Joi.string().allow(""),

  short_description: Joi.string().allow(""),

  price: Joi.number().positive().required(),

  compare_at_price: Joi.number().positive().allow(null),

  category_id: Joi.string().guid({ version: "uuidv4" }).allow(null),

  images: Joi.array().items(Joi.string().uri()).default([]),

  shape: Joi.string().valid("orgánico", "geométrico", "oversized", "clásico"),

  dimensions: Joi.string().allow(""),

  material: Joi.string().allow(""),

  weight: Joi.number().positive(),

  stock: Joi.number().integer().min(0).default(0),

  is_featured: Joi.boolean().default(false),

  is_active: Joi.boolean().default(true),
});
