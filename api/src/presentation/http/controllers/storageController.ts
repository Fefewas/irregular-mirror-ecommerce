import type { RequestHandler } from "express";
import type { StorageService } from "../../../application/storageService";

export function createStorageController(storageService: StorageService) {
  const uploadProductImage: RequestHandler = async (req, res, next) => {
    if (!req.file) {
      res.status(400).json({
        success: false,
        message: "No se envió ninguna imagen",
      });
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
