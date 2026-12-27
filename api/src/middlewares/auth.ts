import type { RequestHandler, Response } from "express";
import jwt from "jsonwebtoken";
import env = require("../config/env");
import type { AuthenticatedUser } from "../types/auth";

function rejectUnauthorized(response: Response, message: string): void {
  response.status(401).json({ success: false, message });
}

const auth: RequestHandler = (req, res, next) => {
  const authorization = req.get("authorization")?.trim();
  const match = authorization?.match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    rejectUnauthorized(res, "Token no proporcionado o invalido.");
    return;
  }

  try {
    const payload = jwt.verify(match[1], env.jwt.secret, {
      algorithms: ["HS256"],
    });
    if (
      typeof payload === "string" ||
      typeof payload.username !== "string" ||
      payload.role !== "admin"
    ) {
      rejectUnauthorized(res, "Token invalido.");
      return;
    }

    const user: AuthenticatedUser = {
      username: payload.username,
      role: "admin",
    };
    req.user = user;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      rejectUnauthorized(res, "Token invalido.");
      return;
    }
    next(error);
  }
};

export = auth;
