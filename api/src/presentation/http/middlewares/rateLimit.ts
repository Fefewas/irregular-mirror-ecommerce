import { rateLimit, type Options } from "express-rate-limit";
import { DomainError } from "../../../domain/errors";
import { sendError } from "../errorResponse";

/** Límite por IP. El contador vive en memoria: se reinicia con el proceso. */
function limiter(message: string, options: Partial<Options>) {
  return rateLimit({
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, res) => {
      sendError(res, new DomainError(429, "TOO_MANY_REQUESTS", message));
    },
    ...options,
  });
}

/** Solo cuentan los intentos fallidos: entrar bien no gasta cupo. */
export function loginLimiter() {
  return limiter("Demasiados intentos. Espera 15 minutos.", {
    windowMs: 15 * 60_000,
    limit: 5,
    skipSuccessfulRequests: true,
  });
}

/** La página de resultado consulta cada 4 s mientras el pago está pendiente. */
export function paymentStatusLimiter() {
  return limiter("Demasiadas consultas. Espera un momento.", {
    windowMs: 60_000,
    limit: 30,
  });
}

/** El checkout cotiza al cambiar de departamento; varias personas pueden compartir IP. */
export function shippingQuoteLimiter() {
  return limiter("Demasiadas consultas. Espera un momento.", {
    windowMs: 60_000,
    limit: 60,
  });
}
