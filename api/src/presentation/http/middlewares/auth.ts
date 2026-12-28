import type { RequestHandler } from "express";
import type { TokenService } from "../../../application/ports/services";
import { unauthorized } from "../../../domain/errors";
import { sendError } from "../errorResponse";

export function createAuthMiddleware(tokens: TokenService): RequestHandler {
  return (req, res, next) => {
    const authorization = req.get("authorization")?.trim();
    const match = authorization?.match(/^Bearer\s+(\S+)$/i);
    if (!match) {
      sendError(res, unauthorized("Token no proporcionado o invalido."));
      return;
    }

    try {
      const user = tokens.verify(match[1]);
      if (!user) {
        sendError(res, unauthorized("Token invalido."));
        return;
      }
      req.user = user;
      next();
    } catch (error) {
      next(error);
    }
  };
}
