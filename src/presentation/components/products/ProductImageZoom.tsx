import { useLayoutEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X, ZoomIn } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";

type ProductImageZoomProps = { src: string; name: string };

/** Foto del producto que se abre completa; dentro, otro toque la acerca. */
export default function ProductImageZoom({ src, name }: ProductImageZoomProps) {
  const [zoomed, setZoomed] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);

  // Al acercar se parte del centro de la foto, no de una esquina.
  useLayoutEffect(() => {
    const element = viewport.current;
    if (!zoomed || !element) return;
    element.scrollLeft = (element.scrollWidth - element.clientWidth) / 2;
    element.scrollTop = (element.scrollHeight - element.clientHeight) / 2;
  }, [zoomed]);

  return (
    <Dialog onOpenChange={() => setZoomed(false)}>
      <DialogTrigger
        aria-label={`Ampliar foto de ${name}`}
        className="relative block h-full w-full cursor-zoom-in rounded-3xl focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-accent"
      >
        <img src={src} alt={name} className="h-full w-full object-cover" />
        <span className="absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-background text-primary shadow-md">
          <ZoomIn className="h-5 w-5" aria-hidden="true" />
        </span>
      </DialogTrigger>

      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50"
        >
          <DialogTitle className="sr-only">Foto de {name}</DialogTitle>
          <div ref={viewport} className="flex h-full w-full overflow-auto">
            <button
              type="button"
              aria-label={zoomed ? "Alejar foto" : "Acercar foto"}
              onClick={() => setZoomed(!zoomed)}
              className={`m-auto shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring ${
                zoomed ? "cursor-zoom-out" : "cursor-zoom-in"
              }`}
            >
              <img
                src={src}
                alt={name}
                className={
                  zoomed
                    ? "h-[180dvh] w-auto max-w-none"
                    : "h-[90dvh] w-auto max-w-[95vw] object-contain"
                }
              />
            </button>
          </div>
          <DialogClose
            aria-label="Cerrar foto"
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-background text-primary shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </DialogClose>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
