import type { ErrorRequestHandler } from "express";
import { sendError } from "../errorResponse";

const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  console.error(err);
  sendError(res, err);
};

export = errorHandler;
