import Joi, { type ObjectSchema } from "joi";
import type { ProductUpdate } from "../../../domain/catalog";
import productFields = require("./productFields");

// El stock solo se cambia indicando qué cantidad se estaba viendo (expected_stock),
// para no borrar lo que una venta haya descontado mientras tanto.
const productUpdateSchema: ObjectSchema<ProductUpdate> =
  Joi.object<ProductUpdate>({
    ...productFields,
    // Al editar se puede enviar solo lo que cambia.
    name: Joi.string(),
    price: Joi.number().positive(),
    expected_stock: Joi.number().integer().min(0),
  }).and("stock", "expected_stock").min(1);

export = productUpdateSchema;
