import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { policies } from "../../content/policies";
import { useShippingRates } from "../../hooks/useShippingRates";

const missingStoreData = [
  ...new Set(policies.flatMap((policy) => policy.missing)),
];

/** Lo que impide vender. Desaparece cuando no falta nada. */
export default function ReadyToSell({
  withoutPackage,
  missingData = missingStoreData,
}: {
  /** Productos activos sin medidas de caja. */
  withoutPackage: number;
  missingData?: string[];
}) {
  const { rates, failed } = useShippingRates();
  const withoutZone = rates.filter((rate) => !rate.zone).length;

  if (!failed && !withoutZone && !withoutPackage && !missingData.length) {
    return null;
  }

  return (
    <section
      aria-labelledby="ready-to-sell"
      className="rounded-2xl border border-accent/40 bg-accent/5 p-6 mb-6 font-body text-sm"
    >
      <h2
        id="ready-to-sell"
        className="font-display text-xl font-semibold text-primary"
      >
        Listo para vender
      </h2>
      <p className="text-muted-foreground mt-1">
        Esto falta para que cualquier cliente pueda comprar.
      </p>
      <ul className="mt-4 space-y-3">
        {failed && (
          <li role="alert" className="text-destructive">
            No se pudieron revisar los destinos de envío. Recarga la página.
          </li>
        )}
        {withoutZone > 0 && (
          <Pending to="/admin/envios" action="Asignar trayectos">
            {withoutZone === 1
              ? "1 departamento sin trayecto: allí no se puede comprar."
              : `${withoutZone} departamentos sin trayecto: allí no se puede comprar.`}
          </Pending>
        )}
        {withoutPackage > 0 && (
          <Pending
            to="/admin/productos?ver=sin-medidas"
            action="Completar medidas"
          >
            {withoutPackage === 1
              ? "1 producto activo sin medidas de caja: no se puede comprar."
              : `${withoutPackage} productos activos sin medidas de caja: no se pueden comprar.`}
          </Pending>
        )}
        {missingData.length > 0 && (
          <li>
            Datos del negocio pendientes: {missingData.join(", ")}. Se completan
            en el código, en <code>store.ts</code>. Si falta alguno de la
            política de datos personales, la tienda no deja pagar.
          </li>
        )}
      </ul>
    </section>
  );
}

function Pending({
  to,
  action,
  children,
}: {
  to: string;
  action: string;
  children: string;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <span>{children}</span>
      <Link
        to={to}
        className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
      >
        {action}
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </Link>
    </li>
  );
}
