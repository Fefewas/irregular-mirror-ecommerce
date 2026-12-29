import React from "react";
import { Link } from "react-router-dom";
import { visiblePolicies } from "../../content/policies";
import { SIC_URL, store, whatsAppUrl } from "../../content/store";

const linkClass =
  "text-sm text-primary-foreground/70 hover:text-primary-foreground transition-colors";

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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12">
          <div>
            <h3 className="font-display text-2xl font-semibold mb-4">
              Irregular Mirror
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
                  className={linkClass}
                >
                  Inicio
                </Link>
              </li>

              <li>
                <Link
                  to="/catalogo"
                  className={linkClass}
                >
                  Catálogo
                </Link>
              </li>

              <li>
                <Link
                  to="/nosotros"
                  className={linkClass}
                >
                  Nosotros
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-body text-sm font-semibold uppercase tracking-wider mb-4 text-primary-foreground/80">
              Ayuda
            </h4>

            <ul className="space-y-2.5">
              {visiblePolicies().map((policy) => (
                <li key={policy.slug}>
                  <Link to={`/politicas/${policy.slug}`} className={linkClass}>
                    {policy.title}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href={SIC_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  Superintendencia de Industria y Comercio
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-body text-sm font-semibold uppercase tracking-wider mb-4 text-primary-foreground/80">
              Contacto
            </h4>

            <ul className="space-y-2.5 text-sm text-primary-foreground/70">
              <li>Colombia</li>
              <li>
                <a href={`mailto:${store.email}`} className={linkClass}>
                  {store.email}
                </a>
              </li>
              {store.whatsapp && (
                <li>
                  <a
                    href={whatsAppUrl(store.whatsapp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    WhatsApp
                  </a>
                </li>
              )}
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
