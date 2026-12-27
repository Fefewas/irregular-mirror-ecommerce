const Joi = require("joi");

module.exports = Joi.object({
  name: Joi.string().min(3).max(100).required(),

  slug: Joi.string().lowercase().required(),

  description: Joi.string().allow("").optional(),

  image_url: Joi.string().uri().allow("").optional(),

  display_order: Joi.number().integer().min(0).default(0),
});
