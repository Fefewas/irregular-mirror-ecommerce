import React, { useRef } from "react";
import { ArrowLeft, ArrowRight, Star, Trash2 } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

type ProductImagesFieldProps = {
  images: string[];
  onChange: (images: string[]) => void;
  uploading: boolean;
  uploadError: string;
  onFiles: (input: HTMLInputElement) => void;
  /** Dirección escrita y sin agregar: el formulario también la guarda. */
  url: string;
  urlError: string;
  onUrlChange: (url: string) => void;
  onAddUrl: () => void;
};

export const IMAGE_URL_ID = "product-image-url";

/** Fotos de un producto: la primera es la principal de la tienda. */
export default function ProductImagesField({
  images,
  onChange,
  uploading,
  uploadError,
  onFiles,
  url,
  urlError,
  onUrlChange,
  onAddUrl,
}: ProductImagesFieldProps) {
  const summary = useRef<HTMLParagraphElement>(null);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };

  const remove = (index: number) => {
    onChange(images.filter((_, position) => position !== index));
    summary.current?.focus(); // el botón que tenía el foco desaparece
  };

  return (
    <div className="space-y-4">
      <p
        ref={summary}
        tabIndex={-1}
        role="status"
        className="rounded text-xs text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {images.length === 0
          ? "Sin imágenes."
          : `${images.length} ${images.length === 1 ? "imagen" : "imágenes"}. La primera es la principal.`}
      </p>

      {images.length > 0 && (
        <ol className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {images.map((image, index) => {
            const position = `imagen ${index + 1}`;
            return (
              <li
                key={image}
                className="overflow-hidden rounded-xl border border-border"
              >
                <div className="relative">
                  <img
                    src={image}
                    alt={`Foto ${index + 1} del producto`}
                    className="aspect-square w-full bg-secondary object-cover"
                  />
                  {index === 0 && (
                    <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                      Principal
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 justify-items-center p-1 sm:grid-cols-4">
                  {/* aria-disabled y no disabled: conserva el foco al llegar al borde. */}
                  <ImageButton
                    label={`Mover antes la ${position}`}
                    inactive={index === 0}
                    onClick={() => move(index, index - 1)}
                  >
                    <ArrowLeft />
                  </ImageButton>
                  <ImageButton
                    label={`Usar como principal la ${position}`}
                    inactive={index === 0}
                    onClick={() => move(index, 0)}
                  >
                    <Star />
                  </ImageButton>
                  <ImageButton
                    label={`Mover después la ${position}`}
                    inactive={index === images.length - 1}
                    onClick={() => move(index, index + 1)}
                  >
                    <ArrowRight />
                  </ImageButton>
                  <ImageButton
                    label={`Quitar la ${position}`}
                    className="text-destructive hover:text-destructive"
                    onClick={() => remove(index)}
                  >
                    <Trash2 />
                  </ImageButton>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div>
        <Label htmlFor="product-image-files">Subir imágenes</Label>
        <Input
          id="product-image-files"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={uploading}
          onChange={(e) => onFiles(e.target)}
          aria-describedby="product-image-help"
          className="mt-1.5"
        />
        <p
          id="product-image-help"
          className="mt-1 text-xs text-muted-foreground"
        >
          JPEG, PNG o WebP, máximo 5 MB cada una. Guarda el producto para
          conservarlas.
        </p>
        {uploading && (
          <p role="status" className="mt-1 text-xs text-muted-foreground">
            Subiendo…
          </p>
        )}
        {uploadError && (
          <p role="alert" className="mt-1 text-xs text-destructive">
            {uploadError}
          </p>
        )}
      </div>

      <div>
        <Label htmlFor={IMAGE_URL_ID}>O agregar por dirección (URL)</Label>
        <div className="mt-1.5 flex gap-2">
          <Input
            id={IMAGE_URL_ID}
            inputMode="url"
            value={url}
            placeholder="https://..."
            aria-invalid={urlError ? true : undefined}
            aria-describedby={urlError ? "product-image-url-error" : undefined}
            onChange={(e) => onUrlChange(e.target.value)}
            onKeyDown={(e: React.KeyboardEvent) => {
              if (e.key !== "Enter") return;
              e.preventDefault(); // Enter agrega la foto, no guarda el producto
              onAddUrl();
            }}
          />
          <Button type="button" variant="outline" onClick={onAddUrl}>
            Agregar
          </Button>
        </div>
        {urlError && (
          <p
            id="product-image-url-error"
            role="alert"
            className="mt-1 text-xs text-destructive"
          >
            {urlError}
          </p>
        )}
      </div>
    </div>
  );
}

function ImageButton({
  label,
  inactive = false,
  className = "",
  onClick,
  children,
}: {
  label: string;
  inactive?: boolean;
  className?: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      aria-disabled={inactive || undefined}
      onClick={inactive ? undefined : onClick}
      className={`h-8 w-8 aria-disabled:opacity-40 ${className}`}
    >
      {children}
    </Button>
  );
}
