import { randomUUID } from "node:crypto";
import supabase = require("../config/supabase");
import type { ImageFormat } from "../types/storage";

const jpegSignature = Buffer.from([0xff, 0xd8, 0xff]);
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

class InvalidImageContentError extends Error {
  readonly status = 400;
  readonly code = "INVALID_IMAGE";

  constructor() {
    super("El contenido no coincide con un formato de imagen permitido.");
  }
}

function detectImageFormat(buffer: Buffer): ImageFormat | null {
  if (buffer.subarray(0, jpegSignature.length).equals(jpegSignature)) {
    return { extension: "jpg", mimeType: "image/jpeg" };
  }
  if (buffer.subarray(0, pngSignature.length).equals(pngSignature)) {
    return { extension: "png", mimeType: "image/png" };
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { extension: "webp", mimeType: "image/webp" };
  }
  return null;
}

class StorageService {
  async uploadProductImage(file: Express.Multer.File): Promise<string> {
    const imageFormat = detectImageFormat(file.buffer);
    if (!imageFormat) throw new InvalidImageContentError();

    const filePath = `products/${randomUUID()}.${imageFormat.extension}`;
    const { error } = await supabase.storage
      .from("products")
      .upload(filePath, file.buffer, {
        contentType: imageFormat.mimeType,
        upsert: false,
      });

    if (error) {
      throw new Error("Error subiendo imagen a Supabase");
    }

    const { data } = supabase.storage.from("products").getPublicUrl(filePath);
    return data.publicUrl;
  }
}

export = new StorageService();
