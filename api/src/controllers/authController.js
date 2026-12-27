const authService = require("../services/authService");

class AuthController {
  async login(req, res, next) {
    try {
      const result = await authService.login(
        req.body.username,

        req.body.password,
      );

      res.status(200).json({
        success: true,

        message: "Inicio de sesión exitoso.",

        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AuthController();
