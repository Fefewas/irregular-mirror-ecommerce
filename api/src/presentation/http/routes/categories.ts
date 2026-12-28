import express from "express";
import type { RequestHandler } from "express";
import type { createCategoryController } from "../controllers/categoryController";
import validate = require("../middlewares/validate");
import categorySchema = require("../validators/categoryValidator");

export function createCategoryRoutes(controller: ReturnType<typeof createCategoryController>, auth: RequestHandler) {
  const router = express.Router();

  router.get("/", controller.getAll);
  router.post("/", auth, validate(categorySchema), controller.create);
  router.put("/:id", auth, validate(categorySchema), controller.update);
  router.patch("/:id", auth, controller.delete);

  return router;
}
