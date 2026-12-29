import { useParams } from "react-router-dom";
import { visiblePolicies } from "../content/policies";
import { formatCOP } from "../lib/formatCurrency";
import { usePageMeta } from "../hooks/usePageMeta";
import { useShippingRates } from "../hooks/useShippingRates";
import PageNotFound from "./PageNotFound";

function ShippingRates() {
  const { rates, unavailable } = useShippingRates();
  const covered = rates.filter((rate) => rate.cost !== null);

  if (unavailable || covered.length === 0) {
    return (
      <p role="status" className="font-body text-muted-foreground">
        {unavailable ?? "Todavía no hay destinos con envío disponible."}
      </p>
    );
  }

  return (
    <table className="w-full text-sm font-body">
      <caption className="text-left text-muted-foreground pb-3">
        Si tu departamento no aparece, todavía no hacemos envíos allí.
      </caption>
      <thead>
        <tr className="border-b border-border">
          <th scope="col" className="text-left font-medium py-2">
            Departamento
          </th>
          <th scope="col" className="text-right font-medium py-2">
            Envío
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {covered.map((rate) => (
          <tr key={rate.department}>
            <td className="py-2">{rate.department}</td>
            <td className="py-2 text-right">
              {rate.cost ? formatCOP(rate.cost) : "Gratis"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function Policy() {
  const { slug } = useParams();
  const policy = visiblePolicies().find((item) => item.slug === slug);
  usePageMeta(policy?.title ?? "Página no encontrada");
  if (!policy) return <PageNotFound />;

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 space-y-10">
      <h1 className="font-display text-4xl sm:text-5xl font-semibold text-primary">
        {policy.title}
      </h1>

      {policy.missing.length > 0 && (
        <p
          role="note"
          className="rounded-xl border border-destructive p-4 text-sm text-destructive font-body"
        >
          Borrador, no visible en producción. Falta completar en
          content/store.ts: {policy.missing.join(", ")}.
        </p>
      )}

      {policy.sections.map((section) => (
        <section key={section.heading} className="space-y-3">
          <h2 className="font-display text-2xl font-semibold text-primary">
            {section.heading}
          </h2>
          {section.paragraphs?.map((text) => (
            <p
              key={text}
              className="font-body text-muted-foreground leading-relaxed wrap-anywhere"
            >
              {text}
            </p>
          ))}
          {section.items && (
            <ul className="list-disc pl-5 space-y-1.5 font-body text-muted-foreground wrap-anywhere">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {policy.slug === "envios" && (
        <section className="space-y-3">
          <h2 className="font-display text-2xl font-semibold text-primary">
            Tarifas por departamento
          </h2>
          <ShippingRates />
        </section>
      )}
    </article>
  );
}
