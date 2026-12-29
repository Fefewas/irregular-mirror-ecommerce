import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import ProductGrid, {
  ProductGridSkeleton,
} from "../components/products/ProductGrid";
import { Button } from "../components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { motion } from "framer-motion";
import type { ProductShape, ProductSort } from "../../domain/catalog";

import { usePageMeta } from "../hooks/usePageMeta";
import { CATEGORIES_STALE_MS, PRODUCTS_STALE_MS } from "../lib/queryCache";
import { useServices } from "../services";

export default function Catalog() {
  usePageMeta(
    "Catálogo",
    "Explora nuestros espejos decorativos de formas irregulares, hechos a mano en Colombia.",
  );
  const services = useServices();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedShape, setSelectedShape] = useState<ProductShape | "all">("all");
  const [sortBy, setSortBy] = useState<ProductSort>("newest");

  // Obtener categorías
  const {
    data: categories = [],
    isLoading: categoriesLoading,
    error: categoriesError,
  } = useQuery({
    queryKey: ["categories"],
    queryFn: () => services.categories.list(),
    staleTime: CATEGORIES_STALE_MS,
  });

  // Obtener productos
  const {
    data: products = [],
    isLoading: productsLoading,
    error: productsError,
  } = useQuery({
    queryKey: ["products", selectedCategory, selectedShape, sortBy],
    queryFn: () =>
      services.products.list({
        category: selectedCategory !== "all" ? selectedCategory : undefined,
        shape: selectedShape !== "all" ? selectedShape : undefined,
        sort: sortBy,
        active: true,
      }),
    staleTime: PRODUCTS_STALE_MS,
  });
  const isLoading = categoriesLoading || productsLoading;
  const error = categoriesError || productsError;

  if (error) {
    return (
      <div className="pt-24 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center py-20">
            <p className="font-body text-lg text-destructive">
              No se pudo cargar el catálogo.
            </p>

            <p className="font-body text-sm text-muted-foreground mt-2">
              Intenta nuevamente más tarde.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <span className="font-body text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            Colección
          </span>

          <h1 className="font-display text-5xl sm:text-6xl font-semibold text-primary mt-2">
            Catálogo
          </h1>

          <p className="font-body text-muted-foreground mt-3 max-w-lg mx-auto">
            Descubre nuestra colección completa de espejos decorativos
            artesanales.
          </p>
        </motion.div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-10 justify-center">
          <Button
            variant={selectedCategory === "all" ? "default" : "outline"}
            onClick={() => setSelectedCategory("all")}
            className="rounded-full font-body text-sm h-9"
          >
            Todos
          </Button>

          {categories.map((cat) => (
            <Button
              key={cat.id}
              variant={selectedCategory === cat.id ? "default" : "outline"}
              onClick={() => setSelectedCategory(cat.id)}
              className="rounded-full font-body text-sm h-9"
            >
              {cat.name}
            </Button>
          ))}

          <div className="w-px h-6 bg-border mx-2 hidden sm:block" />

          <div className="flex w-full flex-wrap gap-3 sm:w-auto">
            <Select value={selectedShape} onValueChange={(value) =>
                setSelectedShape(value as ProductShape | "all")
              }>
              <SelectTrigger
                aria-label="Filtrar por forma"
                className="min-w-40 flex-1 sm:w-44 sm:flex-none rounded-full font-body text-sm h-9"
              >
                <SelectValue placeholder="Forma" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">Todas las formas</SelectItem>
                <SelectItem value="orgánico">Orgánico</SelectItem>
                <SelectItem value="geométrico">Geométrico</SelectItem>
                <SelectItem value="oversized">Oversized</SelectItem>
                <SelectItem value="clásico">Clásico</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={(value) => setSortBy(value as ProductSort)}>
              <SelectTrigger
                aria-label="Ordenar productos"
                className="min-w-40 flex-1 sm:w-44 sm:flex-none rounded-full font-body text-sm h-9"
              >
                <SelectValue placeholder="Ordenar" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="newest">Más recientes</SelectItem>
                <SelectItem value="price_asc">Menor precio</SelectItem>
                <SelectItem value="price_desc">Mayor precio</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Products */}
        {isLoading ? (
          <ProductGridSkeleton />
        ) : products.length === 0 ? (
          <div className="text-center py-20">
            <p className="font-body text-muted-foreground text-lg">
              No se encontraron productos.
            </p>
          </div>
        ) : (
          <ProductGrid products={products} />
        )}
      </div>
    </div>
  );
}
