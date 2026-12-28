import type { RequestHandler } from "express";
import type { Schema } from "joi";
import { validationErrorResponse } from "./validationResponse";

const validate = (schema: Schema): RequestHandler => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    res.status(400).json(validationErrorResponse(error));
    return;
  }

  req.body = value;
  next();
};

export = validate;
