import type { RequestHandler } from "express";
import { invalidRequest } from "../../../domain/errors";
import { sendError } from "../errorResponse";
import type { StorageService } from "../../../application/storageService";

export function createStorageController(storageService: StorageService) {
  const uploadProductImage: RequestHandler = async (req, res, next) => {
    if (!req.file) {
      sendError(
        res,
        invalidRequest("IMAGE_REQUIRED", "No se envió ninguna imagen"),
      );
      return;
    }

    try {
      const url = await storageService.uploadProductImage(req.file);
      res.status(200).json({
        success: true,
        message: "Imagen subida correctamente",
        data: { url },
      });
    } catch (error) {
      next(error);
    }
  };

  return { uploadProductImage };
}
