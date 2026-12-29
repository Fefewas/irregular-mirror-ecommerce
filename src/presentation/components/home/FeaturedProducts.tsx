import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "../ui/button";
import ProductGrid from "../products/ProductGrid";
import { motion } from "framer-motion";
import type { CatalogProduct } from "../../../domain/catalog";

export default function FeaturedProducts({ products }: { products: CatalogProduct[] }) {
  if (!products || products.length === 0) return null;

  return (
    <section className="py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12"
        >
          <div>
            <span className="font-body text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              Destacados
            </span>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold text-primary mt-2">
              Piezas selectas
            </h2>
          </div>
          <Button
            variant="ghost"
            asChild
            className="font-body group self-start sm:self-auto"
          >
            <Link to="/catalogo">
              Ver todo
              <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Button>
        </motion.div>

        <ProductGrid products={products.slice(0, 6)} />
      </div>
    </section>
  );
}
