import express from "express";
import type { createAuthController } from "../controllers/authController";
import validate = require("../middlewares/validate");
import authValidator = require("../validators/authValidator");

export function createAuthRoutes(controller: ReturnType<typeof createAuthController>) {
  const router = express.Router();

  router.post("/login", validate(authValidator), controller.login);

  return router;
}
