import jwt from "jsonwebtoken";
import env = require("../config/env");
import type { LoginCredentials, LoginResult } from "../types/auth";

class AuthenticationError extends Error {
  readonly status = 401;
  readonly code = "INVALID_CREDENTIALS";

  constructor() {
    super("Usuario o contraseña incorrectos.");
  }
}

class AuthService {
  async login({
    username,
    password,
  }: LoginCredentials): Promise<LoginResult> {
    if (
      username !== env.admin.username ||
      password !== env.admin.password
    ) {
      throw new AuthenticationError();
    }

    const token = jwt.sign(
      { username, role: "admin" },
      env.jwt.secret,
      {
        algorithm: "HS256",
        expiresIn: env.jwt.expireTime,
      },
    );

    return {
      token,
      expiresIn: env.jwt.expireTime,
    };
  }
}

export = new AuthService();
