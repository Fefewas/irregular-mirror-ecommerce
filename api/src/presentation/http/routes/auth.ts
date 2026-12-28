import express from "express";
import type { createAuthController } from "../controllers/authController";
import { loginLimiter } from "../middlewares/rateLimit";
import validate = require("../middlewares/validate");
import authValidator = require("../validators/authValidator");

export function createAuthRoutes(controller: ReturnType<typeof createAuthController>) {
  const router = express.Router();

  router.post("/login", loginLimiter(), validate(authValidator), controller.login);

  return router;
}
