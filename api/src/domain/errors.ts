export type ErrorDetail = { field: string; message: string };

/**
 * Error previsto. Su mensaje es apto para el cliente; la capa HTTP traduce
 * `status`, `code` y `details` a la respuesta.
 */
export class DomainError extends Error {
  readonly status: number;
  readonly code: string;
  details?: ErrorDetail[];

  constructor(status: number, code: string, message: string, cause?: unknown) {
    super(message, cause === undefined ? undefined : { cause });
    this.status = status;
    this.code = code;
  }
}

export function invalidRequest(code: string, message: string): DomainError {
  return new DomainError(400, code, message);
}

export function unauthorized(message: string): DomainError {
  return new DomainError(401, "UNAUTHORIZED", message);
}

export function notFound(code: string, message: string): DomainError {
  return new DomainError(404, code, message);
}

export function conflict(code: string, message: string): DomainError {
  return new DomainError(409, code, message);
}

export function validationFailed(details: ErrorDetail[]): DomainError {
  const error = new DomainError(400, "VALIDATION_ERROR", "Datos invalidos.");
  error.details = details;
  return error;
}
