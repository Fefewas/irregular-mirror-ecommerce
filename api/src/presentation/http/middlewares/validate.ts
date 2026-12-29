import type { RequestHandler } from "express";
import type { Schema } from "joi";
import { joiError, sendError } from "../errorResponse";

/** Valida el cuerpo o, con "params", los parámetros de la ruta. */
const validate = (
  schema: Schema,
  source: "body" | "params" = "body",
): RequestHandler => (req, res, next) => {
  const { error, value } = schema.validate(req[source], {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    sendError(res, joiError(error));
    return;
  }

  req[source] = value;
  next();
};

export = validate;
