import type { RequestHandler, Response } from "express";
import multer from "multer";
import type { SupportedImageMimeType } from "../../../domain/image";

class UnsupportedImageMimeTypeError extends Error {}

function isSupportedMimeType(
  mimeType: string,
): mimeType is SupportedImageMimeType {
  return (
    mimeType === "image/jpeg" ||
    mimeType === "image/png" ||
    mimeType === "image/webp"
  );
}

function rejectUpload(
  response: Response,
  status: number,
  message: string,
): void {
  response.status(status).json({ success: false, message });
}

const parseImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 0,
    parts: 1,
  },
  fileFilter: (_req, file, callback) => {
    if (!isSupportedMimeType(file.mimetype)) {
      callback(new UnsupportedImageMimeTypeError());
      return;
    }
    callback(null, true);
  },
}).single("image");

const upload: RequestHandler = (req, res, next) => {
  parseImage(req, res, (error?: unknown) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        rejectUpload(res, 413, "La imagen excede el límite de 5 MB.");
      } else {
        rejectUpload(res, 400, "La solicitud de carga no es válida.");
      }
      return;
    }

    if (error instanceof UnsupportedImageMimeTypeError) {
      rejectUpload(res, 400, "Formato de imagen no permitido.");
      return;
    }

    next(error);
  });
};

export = upload;
