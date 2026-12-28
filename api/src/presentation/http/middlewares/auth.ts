import type { RequestHandler, Response } from "express";
import type { TokenService } from "../../../application/ports/services";

function rejectUnauthorized(response: Response, message: string): void {
  response.status(401).json({ success: false, message });
}

export function createAuthMiddleware(tokens: TokenService): RequestHandler {
  return (req, res, next) => {
    const authorization = req.get("authorization")?.trim();
    const match = authorization?.match(/^Bearer\s+(\S+)$/i);
    if (!match) {
      rejectUnauthorized(res, "Token no proporcionado o invalido.");
      return;
    }

    try {
      const user = tokens.verify(match[1]);
      if (!user) {
        rejectUnauthorized(res, "Token invalido.");
        return;
      }
      req.user = user;
      next();
    } catch (error) {
      next(error);
    }
  };
}
