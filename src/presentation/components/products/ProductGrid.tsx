import ProductCard from "./ProductCard";
import { Skeleton } from "../ui/skeleton";
import type { CatalogProduct } from "../../../domain/catalog";

const columns = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8";

/** Con uno o dos productos la cuadrícula se centra, para no dejar columnas vacías. */
function gridClass(count: number) {
  if (count === 1) return "grid max-w-sm mx-auto";
  if (count === 2) {
    return "grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 max-w-3xl mx-auto";
  }
  return columns;
}

export default function ProductGrid({ products }: { products: CatalogProduct[] }) {
  return (
    <div className={gridClass(products.length)}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export function ProductGridSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Cargando productos…</span>
      <div aria-hidden="true" className={columns}>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i}>
            <Skeleton className="aspect-[4/5] rounded-2xl motion-reduce:animate-none" />
            <Skeleton className="mt-4 h-5 w-2/3 motion-reduce:animate-none" />
            <Skeleton className="mt-2 h-4 w-1/3 motion-reduce:animate-none" />
          </div>
        ))}
      </div>
    </div>
  );
}
