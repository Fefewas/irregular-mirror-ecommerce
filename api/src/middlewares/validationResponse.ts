import type { ValidationError } from "joi";

export function validationErrorResponse(error: ValidationError) {
  return {
    success: false,
    message: "Datos invalidos.",
    errors: error.details.map((detail) => ({
      field: detail.path.join("."),
      message: detail.message,
    })),
  };
}
