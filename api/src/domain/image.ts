export type SupportedImageMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp";

export interface ImageFormat {
  extension: "jpg" | "png" | "webp";
  mimeType: SupportedImageMimeType;
}

export type UploadedImage = {
  buffer: Buffer;
  mimetype: string;
};

const jpegSignature = Buffer.from([0xff, 0xd8, 0xff]);
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Reconoce el formato por su firma binaria, no por el MIME declarado. */
export function detectImageFormat(buffer: Buffer): ImageFormat | null {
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
