const storageService = require("../services/storageService");

class StorageController {
  async uploadProductImage(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "No se envió ninguna imagen",
        });
      }

      const url = await storageService.uploadProductImage(req.file);

      res.status(200).json({
        success: true,
        message: "Imagen subida correctamente",
        data: {
          url,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new StorageController();
