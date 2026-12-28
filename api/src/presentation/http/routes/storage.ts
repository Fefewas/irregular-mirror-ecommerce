import express from "express";
import type { RequestHandler } from "express";
import type { createStorageController } from "../controllers/storageController";
import upload = require("../middlewares/upload");

export function createStorageRoutes(controller: ReturnType<typeof createStorageController>, auth: RequestHandler) {
  const router = express.Router();

  router.post("/upload-image", auth, upload, controller.uploadProductImage);

  return router;
}
