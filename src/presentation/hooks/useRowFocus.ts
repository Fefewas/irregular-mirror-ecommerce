import { useEffect, useRef } from "react";

/**
 * Devuelve el foco al control de la fila que abrió un diálogo. Si la fila salió
 * de la lista (se eliminó o ya no cumple el filtro), lo lleva al título, para que
 * quien usa teclado no vuelva al inicio de la página.
 */
export function useRowFocus() {
  const opener = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // Sin dependencias: la fila puede desaparecer en cualquier dibujado posterior.
  useEffect(() => {
    if (!opener.current || opener.current.isConnected) return;
    if (document.activeElement === document.body) heading.current?.focus();
    opener.current = null;
  });

  return {
    /** Llamar al abrir el diálogo, con el control que lo abrió. */
    rememberOpener: (element: HTMLElement | null) => {
      opener.current = element;
    },
    heading,
    restoreFocus: (event: Event) => {
      event.preventDefault();
      const target = opener.current?.isConnected
        ? opener.current
        : heading.current;
      target?.focus();
    },
  };
}
