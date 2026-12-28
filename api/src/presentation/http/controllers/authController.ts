import type { RequestHandler } from "express";
import type { LoginCredentials } from "../../../domain/auth";
import type { AuthService } from "../../../application/authService";

export function createAuthController(authService: AuthService) {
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

  return { login };
}
