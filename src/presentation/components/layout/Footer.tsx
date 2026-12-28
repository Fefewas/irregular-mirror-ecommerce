import React from "react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="relative bg-primary text-primary-foreground overflow-hidden">
      {/* Reflected brand name */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 pointer-events-none select-none overflow-hidden"
      >
        <div className="text-center">
          <span className="font-display text-[8vw] font-bold opacity-[0.04] leading-none block transform scale-y-[-1] translate-y-[30%]">
            IRREGULAR MIRROR
          </span>
        </div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          <div>
            <h3 className="font-display text-2xl font-semibold mb-4">
              Irregular mirror
            </h3>

            <p className="text-primary-foreground/60 font-body text-sm leading-relaxed max-w-sm">
              Espejos decorativos artesanales que transforman tus espacios.
              Diseños únicos, fabricados con pasión en Colombia.
            </p>
          </div>

          <div>
            <h4 className="font-body text-sm font-semibold uppercase tracking-wider mb-4 text-primary-foreground/80">
              Navegación
            </h4>

            <ul className="space-y-2.5">
              <li>
                <Link
                  to="/"
                  className="text-sm text-primary-foreground/50 hover:text-primary-foreground transition-colors"
                >
                  Inicio
                </Link>
              </li>

              <li>
                <Link
                  to="/catalogo"
                  className="text-sm text-primary-foreground/50 hover:text-primary-foreground transition-colors"
                >
                  Catálogo
                </Link>
              </li>

              <li>
                <Link
                  to="/nosotros"
                  className="text-sm text-primary-foreground/50 hover:text-primary-foreground transition-colors"
                >
                  Nosotros
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-body text-sm font-semibold uppercase tracking-wider mb-4 text-primary-foreground/80">
              Contacto
            </h4>

            <ul className="space-y-2.5 text-sm text-primary-foreground/50">
              <li>Colombia</li>
              <li>info@irregularmirror.com</li>
              <li>Envíos a todo el país</li>
            </ul>
          </div>
        </div>

        <div className="mt-16 pt-8 border-t border-primary-foreground/10 text-center">
          <p className="text-xs text-primary-foreground/60 font-body">
            © {new Date().getFullYear()} Irregular Mirror. Todos los derechos
            reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}
