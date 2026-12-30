import { useParams } from "react-router-dom";
import { visiblePolicies } from "../content/policies";
import { usePageMeta } from "../hooks/usePageMeta";
import { useShippingRates } from "../hooks/useShippingRates";
import PageNotFound from "./PageNotFound";

function ShippingDestinations() {
  const { rates, unavailable } = useShippingRates();
  const covered = rates.filter((rate) => rate.zone !== null);

  if (unavailable || covered.length === 0) {
    return (
      <p role="status" className="font-body text-muted-foreground">
        {unavailable ?? "Todavía no hay destinos con envío disponible."}
      </p>
    );
  }

  return (
    <>
      <p className="font-body text-muted-foreground">
        Si tu departamento no aparece, todavía no hacemos envíos allí.
      </p>
      <ul className="columns-2 sm:columns-3 list-disc pl-5 space-y-1.5 font-body text-muted-foreground">
        {covered.map((rate) => (
          <li key={rate.department}>{rate.department}</li>
        ))}
      </ul>
    </>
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
            Destinos
          </h2>
          <ShippingDestinations />
        </section>
      )}
    </article>
  );
}
