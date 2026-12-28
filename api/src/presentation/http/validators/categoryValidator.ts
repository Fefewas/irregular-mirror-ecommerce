import Joi, { type ObjectSchema } from "joi";
import type { CategoryInsert } from "../../../domain/catalog";

type CategoryInput = Pick<CategoryInsert, "name" | "slug"> &
  Omit<CategoryInsert, "name" | "slug">;

const categorySchema: ObjectSchema<CategoryInput> = Joi.object<CategoryInput>({
  name: Joi.string().min(3).max(100).required(),
  slug: Joi.string().lowercase().required(),
  description: Joi.string().allow("").optional(),
  image_url: Joi.string().uri().allow("").optional(),
  display_order: Joi.number().integer().min(0).default(0),
});

export = categorySchema;
