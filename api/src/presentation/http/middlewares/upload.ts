import type { RequestHandler } from "express";
import multer from "multer";
import { DomainError, invalidRequest } from "../../../domain/errors";
import type { SupportedImageMimeType } from "../../../domain/image";
import { sendError } from "../errorResponse";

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
      sendError(
        res,
        error.code === "LIMIT_FILE_SIZE"
          ? new DomainError(
              413,
              "IMAGE_TOO_LARGE",
              "La imagen excede el límite de 5 MB.",
            )
          : invalidRequest(
              "INVALID_UPLOAD",
              "La solicitud de carga no es válida.",
            ),
      );
      return;
    }

    if (error instanceof UnsupportedImageMimeTypeError) {
      sendError(
        res,
        invalidRequest(
          "UNSUPPORTED_IMAGE_TYPE",
          "Formato de imagen no permitido.",
        ),
      );
      return;
    }

    next(error);
  });
};

export = upload;
