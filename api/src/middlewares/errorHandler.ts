import type { ErrorRequestHandler } from "express";

const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  const status =
    err instanceof Error &&
    "status" in err &&
    typeof err.status === "number"
      ? err.status
      : 500;
  const code =
    err instanceof Error && "code" in err && typeof err.code === "string"
      ? err.code
      : "INTERNAL_SERVER_ERROR";
  const message =
    err instanceof Error && err.message
      ? err.message
      : "Error interno del servidor";

  console.error(err);

  res.status(status).json({ success: false, error: { code, message, status } });
};

export = errorHandler;
