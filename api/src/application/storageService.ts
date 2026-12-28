import { randomUUID } from "node:crypto";
import { DomainError } from "../domain/errors";
import { detectImageFormat, type UploadedImage } from "../domain/image";
import type { ImageStorage } from "./ports/services";

export class StorageService {
  constructor(private readonly storage: ImageStorage) {}

  async uploadProductImage(file: UploadedImage): Promise<string> {
    const format = detectImageFormat(file.buffer);
    if (!format) {
      throw new DomainError(
        400,
        "INVALID_IMAGE",
        "El contenido no coincide con un formato de imagen permitido.",
      );
    }
    return this.storage.upload(
      `products/${randomUUID()}.${format.extension}`,
      file.buffer,
      format.mimeType,
    );
  }
}
