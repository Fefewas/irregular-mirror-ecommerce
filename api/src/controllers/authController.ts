import type { RequestHandler } from "express";
import type { LoginCredentials } from "../types/auth";
import authService = require("../services/authService");

const login: RequestHandler<
  Record<string, string>,
  unknown,
  LoginCredentials
> = async (req, res, next) => {
  try {
    const result = await authService.login(req.body);

    res.status(200).json({
      success: true,
      message: "Inicio de sesión exitoso.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export = { login };
