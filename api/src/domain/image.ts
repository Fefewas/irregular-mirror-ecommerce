export type SupportedImageMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp";

export interface ImageFormat {
  extension: "jpg" | "png" | "webp";
  mimeType: SupportedImageMimeType;
}
