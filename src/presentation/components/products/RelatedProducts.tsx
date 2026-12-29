import { useQuery } from "@tanstack/react-query";
import ProductGrid from "./ProductGrid";
import type { Product } from "../../../domain/catalog";
import { PRODUCTS_STALE_MS } from "../../lib/queryCache";
import { useServices } from "../../services";

/** Otros productos, primero los de la misma categoría y luego los de la misma forma. */
export default function RelatedProducts({ product }: { product: Product }) {
  const services = useServices();
  const { data = [] } = useQuery({
    queryKey: ["products", "related"],
    queryFn: () => services.products.list({ active: true }),
    staleTime: PRODUCTS_STALE_MS,
  });

  const affinity = (other: Product) =>
    (product.category_id && other.category_id === product.category_id ? 2 : 0) +
    (product.shape && other.shape === product.shape ? 1 : 0);
  const related = data
    .filter((other) => other.id !== product.id)
    .sort((a, b) => affinity(b) - affinity(a))
    .slice(0, 3);

  // Es un complemento: si falla o no hay otros productos, no se muestra.
  if (related.length === 0) return null;

  return (
    <section aria-labelledby="related-title" className="mt-24">
      <h2
        id="related-title"
        className="font-display text-3xl sm:text-4xl font-semibold text-primary text-center mb-10"
      >
        También te puede gustar
      </h2>
      <ProductGrid products={related} />
    </section>
  );
}
