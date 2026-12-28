import type { RequestHandler } from "express";
import type { Schema } from "joi";
import { joiError, sendError } from "../errorResponse";

const validate = (schema: Schema): RequestHandler => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    sendError(res, joiError(error));
    return;
  }

  req.body = value;
  next();
};

export = validate;
