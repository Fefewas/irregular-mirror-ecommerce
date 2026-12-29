import { Component, Suspense, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { useLocation } from "react-router-dom";
import { retryFailedPages } from "../lib/lazyPage";
import { Button } from "./ui/button";

type BoundaryProps = { resetKey: string; children: ReactNode };
type BoundaryState = { failed: boolean };

class ErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false };

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }

  componentDidUpdate(previous: BoundaryProps) {
    // Cualquier navegación saca del error, también repetir el mismo enlace.
    if (this.state.failed && previous.resetKey !== this.props.resetKey) {
      retryFailedPages();
      this.setState({ failed: false });
    }
  }

  componentWillUnmount() {
    // Al cambiar de sección (tienda, panel) este límite desaparece: sin esto, el
    // siguiente encontraría la página todavía fallida.
    if (this.state.failed) retryFailedPages();
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div
        role="alert"
        className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center"
      >
        <h1 className="font-display text-3xl text-primary">
          No pudimos cargar esta página
        </h1>
        <p className="font-body text-muted-foreground">
          Revisa tu conexión y vuelve a intentarlo.
        </p>
        <Button
          className="rounded-full font-body"
          onClick={() => window.location.reload()}
        >
          Recargar página
        </Button>
      </div>
    );
  }
}

/**
 * Espera el código de una página diferida y muestra una salida si no llega: sin
 * conexión, o porque un despliegue nuevo reemplazó los archivos.
 */
export default function PageBoundary({ children }: { children: ReactNode }) {
  const { key } = useLocation();
  return (
    <ErrorBoundary resetKey={key}>
      <Suspense
        fallback={
          <div
            role="status"
            className="min-h-screen flex items-center justify-center"
          >
            <Loader2
              aria-hidden="true"
              className="w-8 h-8 animate-spin text-accent"
            />
            <span className="sr-only">Cargando página…</span>
          </div>
        }
      >
        {children}
      </Suspense>
    </ErrorBoundary>
  );
}
