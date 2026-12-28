/** Resumen de un error apto para logs: sin mensajes que puedan llevar datos. */
export function errorSummary(error: unknown): { name: string; code?: string } {
  const name = error instanceof Error ? error.name : "UnknownError";
  const code = errorCode(error);
  return code ? { name, code } : { name };
}

export function errorCode(error: unknown): string | undefined {
  return typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string" &&
    /^[A-Z0-9_]+$/.test(error.code)
    ? error.code
    : undefined;
}

export function safeCause(operation: string, error: unknown): Error {
  const code = errorCode(error);
  return new Error(`${operation} failed${code ? ` (${code})` : ""}`);
}
