import React, { useEffect, useRef, useState } from "react";
import { useParams, Link, useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";


import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import ProductImageZoom from "../components/products/ProductImageZoom";
import RelatedProducts from "../components/products/RelatedProducts";

import {
  ShoppingBag,
  Minus,
  Plus,
  ChevronLeft,
  Ruler,
  Weight,
  Layers,
  Loader2,
  ShieldCheck,
  Truck,
} from "lucide-react";

import { formatCOP } from "../lib/formatCurrency";
import { motion } from "framer-motion";
import { toast } from "sonner";
import type { StoreOutletContext } from "../storeContext";

import { visiblePolicies } from "../content/policies";
import { store } from "../content/store";
import { usePageMeta } from "../hooks/usePageMeta";
import { PRODUCTS_STALE_MS } from "../lib/queryCache";
import { useServices } from "../services";

export default function ProductDetail() {
  const { slug } = useParams();
  // Al pasar a otro producto se reinician la cantidad y la foto elegida.
  return <ProductDetailContent key={slug} slug={slug} />;
}

function ProductDetailContent({ slug }: { slug?: string }) {
  const services = useServices();
  const { openCart, setViewedProduct } = useOutletContext<StoreOutletContext>();

  const [qty, setQty] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const addButton = useRef<HTMLButtonElement>(null);
  const [addButtonHidden, setAddButtonHidden] = useState(false);

  const {
    data: product,
    isPending,
    isLoadingError,
    fetchStatus,
  } = useQuery({
    queryKey: ["products", "slug", slug],
    queryFn: () => services.products.findBySlug(slug ?? ""),
    // «No encontrado» no se guarda: el producto pudo publicarse hace un momento.
    staleTime: (query) => (query.state.data ? PRODUCTS_STALE_MS : 0),
  });
  // Sin conexión, React Query deja la consulta en pausa hasta que vuelva.
  const offline = isPending && fetchStatus === "paused";

  const productName = product?.name ?? null;
  let pageTitle = productName;
  if (isLoadingError) pageTitle = "Error al cargar el producto";
  else if (!isPending && !product) pageTitle = "Producto no encontrado";
  usePageMeta(pageTitle, product?.short_description);
  useEffect(() => {
    setViewedProduct(productName);
    return () => setViewedProduct(null);
  }, [productName, setViewedProduct]);

  // En celular, la barra de compra aparece solo cuando el botón no se ve.
  const productId = product?.id;
  useEffect(() => {
    if (!addButton.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setAddButtonHidden(!entry.isIntersecting),
      // El menú fijo de arriba tapa el botón antes de que salga de la pantalla.
      { rootMargin: "-80px 0px 0px" },
    );
    observer.observe(addButton.current);
    return () => observer.disconnect();
  }, [productId]);

  if (offline) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 pt-20 px-4 text-center">
        <h2 className="font-display text-3xl text-primary">Sin conexión</h2>
        <p role="status" className="font-body text-muted-foreground">
          El producto se cargará cuando vuelva internet.
        </p>
      </div>
    );
  }

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  if (isLoadingError) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 pt-20">
        <h2 className="font-display text-3xl text-primary">
          Error al cargar el producto
        </h2>

        <p className="font-body text-muted-foreground">
          No pudimos obtener la información del producto.
        </p>

        <Button asChild variant="outline" className="rounded-full font-body">
          <Link to="/catalogo">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Volver al catálogo
          </Link>
        </Button>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 pt-20">
        <h2 className="font-display text-3xl text-primary">
          Producto no encontrado
        </h2>

        <Button asChild variant="outline" className="rounded-full font-body">
          <Link to="/catalogo">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Volver al catálogo
          </Link>
        </Button>
      </div>
    );
  }

  const images = Array.isArray(product.images) ? product.images : [];

  const helpPolicies = visiblePolicies().filter((policy) =>
    ["envios", "cambios-y-garantia"].includes(policy.slug),
  );

  const handleAdd = () => {
    services.cart.add(product, qty);

    toast.success(`${product.name} agregado al carrito`);

    openCart();
  };

  return (
    <div>
      <div className="pt-24 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            to="/catalogo"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors font-body mb-8"
          >
            <ChevronLeft className="w-4 h-4" />
            Catálogo
          </Link>

          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16">
            {/* Images */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-4"
            >
              <div className="aspect-[4/5] rounded-3xl overflow-hidden bg-secondary/30">
                {images[selectedImage] ? (
                  <ProductImageZoom
                    src={images[selectedImage]}
                    name={product.name}
                  />
                ) : (
                  <div aria-hidden="true" className="w-full h-full flex items-center justify-center text-muted-foreground/30">
                    <span className="font-display text-6xl">✦</span>
                  </div>
                )}
              </div>

              {images.length > 1 && (
                <div className="flex gap-3">
                  {images.map((img, i) => (
                    <button
                      key={i}
                      aria-label={`Ver imagen ${i + 1}`}
                      aria-pressed={selectedImage === i}
                      onClick={() => setSelectedImage(i)}
                      className={`w-20 h-20 rounded-xl overflow-hidden border-2 transition-colors ${
                        selectedImage === i
                          ? "border-accent"
                          : "border-transparent"
                      }`}
                    >
                      <img
                        src={img}
                        alt={`${product.name} ${i + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </motion.div>

            {/* Info */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="lg:sticky lg:top-28 lg:self-start space-y-6"
            >
              {product.shape && (
                <Badge
                  variant="secondary"
                  className="font-body text-xs uppercase tracking-wider"
                >
                  {product.shape}
                </Badge>
              )}

              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-primary leading-tight">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-body text-3xl font-bold text-primary">
                  {formatCOP(product.price)}
                </span>

                {product.compare_at_price &&
                  product.compare_at_price > product.price && (
                    <span className="font-body text-lg text-muted-foreground line-through">
                      {formatCOP(product.compare_at_price)}
                    </span>
                  )}
              </div>

              {product.description && (
                <p className="font-body text-muted-foreground leading-relaxed">
                  {product.description}
                </p>
              )}

              {/* Specs */}
              <div className="grid grid-cols-3 gap-4 py-6 border-y border-border">
                {product.dimensions && (
                  <div className="text-center space-y-1">
                    <Ruler className="w-5 h-5 mx-auto text-accent" />

                    <p className="text-xs text-muted-foreground font-body">
                      Dimensiones
                    </p>

                    <p className="text-sm font-medium font-body">
                      {product.dimensions}
                    </p>
                  </div>
                )}

                {product.weight && (
                  <div className="text-center space-y-1">
                    <Weight className="w-5 h-5 mx-auto text-accent" />

                    <p className="text-xs text-muted-foreground font-body">
                      Peso
                    </p>

                    <p className="text-sm font-medium font-body">
                      {product.weight} kg
                    </p>
                  </div>
                )}

                {product.material && (
                  <div className="text-center space-y-1">
                    <Layers className="w-5 h-5 mx-auto text-accent" />

                    <p className="text-xs text-muted-foreground font-body">
                      Material
                    </p>

                    <p className="text-sm font-medium font-body">
                      {product.material}
                    </p>
                  </div>
                )}
              </div>

              {/* Add to cart */}
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center border border-border rounded-full">
                  <button
                    aria-label="Disminuir cantidad"
                    onClick={() => setQty(Math.max(1, qty - 1))}
                    className="w-10 h-10 flex items-center justify-center hover:bg-secondary rounded-l-full transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>

                  <span className="w-10 text-center font-body font-medium">
                    {qty}
                  </span>

                  <button
                    aria-label="Aumentar cantidad"
                    onClick={() => setQty(qty + 1)}
                    className="w-10 h-10 flex items-center justify-center hover:bg-secondary rounded-r-full transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <Button
                  ref={addButton}
                  onClick={handleAdd}
                  className="flex-1 h-12 bg-accent text-accent-foreground hover:bg-accent/90 rounded-full font-body font-semibold"
                  disabled={product.stock === 0}
                >
                  <ShoppingBag className="w-4 h-4 mr-2" />

                  {product.stock === 0 ? "Agotado" : "Agregar al Carrito"}
                </Button>
              </div>

              {product.stock !== undefined &&
                product.stock > 0 &&
                (product.stock <= 5 ? (
                  <p className="text-sm text-accent font-body font-medium">
                    ¡Solo quedan {product.stock} unidades!
                  </p>
                ) : (
                  <p className="text-sm text-accent font-body font-medium">
                    ¡Disponible! {product.stock} unidades.
                  </p>
                ))}

              <div className="rounded-2xl bg-secondary/50 p-5 space-y-3 text-sm font-body">
                <p className="flex gap-3">
                  <Truck className="w-5 h-5 shrink-0 text-accent" aria-hidden="true" />
                  Entrega en {store.deliveryTime}. El envío se calcula antes de
                  pagar, según el tamaño del espejo y tu departamento.
                </p>
                <p className="flex gap-3">
                  <ShieldCheck className="w-5 h-5 shrink-0 text-accent" aria-hidden="true" />
                  Pago seguro con Wompi.
                </p>
                {helpPolicies.length > 0 && (
                  <ul className="flex flex-wrap gap-x-5 gap-y-2">
                    {helpPolicies.map((policy) => (
                      <li key={policy.slug}>
                        <Link
                          to={`/politicas/${policy.slug}`}
                          className="text-accent underline underline-offset-4"
                        >
                          {policy.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </motion.div>
          </div>

          <RelatedProducts product={product} />
        </div>
      </div>

      {/* Se queda dentro de la página del producto: no tapa el pie. */}
      {addButtonHidden && product.stock > 0 && (
        <div className="sticky bottom-0 z-30 h-0 lg:hidden">
          <div
            className={`absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 border-t border-border bg-background px-4 py-3 ${
              store.whatsapp ? "pr-20" : ""
            }`}
          >
            <span className="font-body text-lg font-bold text-primary">
              {formatCOP(product.price)}
            </span>
            <Button
              onClick={handleAdd}
              className="h-11 flex-1 max-w-60 bg-accent text-accent-foreground hover:bg-accent/90 rounded-full font-body font-semibold"
            >
              Agregar al carrito
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
