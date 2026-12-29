import { createElement, lazy, type ComponentType } from "react";

type LoadPage = () => Promise<{ default: ComponentType }>;

const failedPages = new Set<() => void>();

async function siteResponds(): Promise<boolean> {
  try {
    const response = await fetch(window.location.href, { cache: "no-store" });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Página que se descarga al visitarla. React.lazy recuerda para siempre una
 * descarga fallida; aquí se puede volver a intentar con retryFailedPages().
 */
export function lazyPage(load: LoadPage): ComponentType {
  const create = (isRetry: boolean) =>
    lazy(async () => {
      const { pathname } = window.location;
      try {
        return await load();
      } catch (error) {
        // Hay navegadores que recuerdan el fallo de un módulo, y un despliegue
        // pudo reemplazar el archivo: solo recargar lo arregla. Tras recargar se
        // empieza por un primer intento, así que no se repite sin parar.
        // Si el cliente ya se fue a otra página, recargar borraría lo que escribe.
        if (
          isRetry &&
          (await siteResponds()) &&
          window.location.pathname === pathname
        ) {
          window.location.reload();
          return new Promise<never>(() => {}); // sigue «Cargando página…»
        }
        failedPages.add(renew);
        throw error;
      }
    });
  let current = create(false);
  const renew = () => {
    current = create(true);
  };
  return function LazyPage() {
    return createElement(current);
  };
}

/** Solo al navegar: renovar durante el render reintentaría sin parar. */
export function retryFailedPages() {
  failedPages.forEach((renew) => renew());
  failedPages.clear();
}
