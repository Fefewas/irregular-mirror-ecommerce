import Joi, { type ObjectSchema } from "joi";
import type { ProductInsert } from "../../../domain/catalog";
import productFields = require("./productFields");

type ProductInput = Pick<ProductInsert, "name" | "price"> &
  Omit<ProductInsert, "name" | "price">;

const productSchema: ObjectSchema<ProductInput> = Joi.object<ProductInput>({
  ...productFields,
  images: productFields.images.default([]),
  stock: productFields.stock.default(0),
  is_featured: productFields.is_featured.default(false),
  is_active: productFields.is_active.default(true),
});

export = productSchema;
