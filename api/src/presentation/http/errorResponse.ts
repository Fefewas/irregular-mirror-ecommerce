import type { Response } from "express";
import type { ValidationError } from "joi";
import { DomainError, validationFailed } from "../../domain/errors";

export type ErrorBody = {
  success: false;
  error: {
    code: string;
    message: string;
    status: number;
    details?: DomainError["details"];
  };
};

/** Errores de Express y body-parser: traen `status` y, a veces, `type`. */
function requestError(error: unknown): DomainError | null {
  if (typeof error !== "object" || error === null) return null;
  const { status, type } = error as { status?: unknown; type?: unknown };

  if (type === "entity.parse.failed") {
    return new DomainError(400, "INVALID_JSON", "El JSON enviado no es válido.");
  }
  if (type === "entity.too.large") {
    return new DomainError(
      413,
      "PAYLOAD_TOO_LARGE",
      "La solicitud es demasiado grande.",
    );
  }
  if (typeof type === "string" && typeof status === "number" && status < 500) {
    return new DomainError(status, "BAD_REQUEST", "La solicitud no es válida.");
  }
  return null;
}

export function toErrorBody(error: unknown): ErrorBody {
  const known = error instanceof DomainError ? error : requestError(error);
  // Lo imprevisto nunca expone su mensaje: puede llevar detalles internos.
  const { status, code, message, details } = known ?? {
    status: 500,
    code: "INTERNAL_SERVER_ERROR",
    message: "Error interno del servidor",
    details: undefined,
  };

  return {
    success: false,
    error: { code, message, status, ...(details && { details }) },
  };
}

/** Única función que responde errores al cliente. */
export function sendError(response: Response, error: unknown): void {
  const body = toErrorBody(error);
  response.status(body.error.status).json(body);
}

export function joiError(error: ValidationError): DomainError {
  return validationFailed(
    error.details.map((detail) => ({
      field: detail.path.join("."),
      message: detail.message,
    })),
  );
}
