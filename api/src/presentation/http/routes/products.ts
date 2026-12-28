import express from "express";
import type { RequestHandler } from "express";
import type { createProductController } from "../controllers/productController";
import validate = require("../middlewares/validate");
import productSchema = require("../validators/productValidator");
import productUpdateSchema = require("../validators/productUpdateValidator");

export function createProductRoutes(controller: ReturnType<typeof createProductController>, auth: RequestHandler) {
  const router = express.Router();

  router.get("/", controller.getAll);
  router.get("/:slug", controller.getBySlug);
  router.post("/", auth, validate(productSchema), controller.create);
  router.put("/:id", auth, validate(productUpdateSchema), controller.update);
  router.patch("/:id", auth, controller.delete);

  return router;
}
