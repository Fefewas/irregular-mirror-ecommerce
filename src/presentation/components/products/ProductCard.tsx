import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { formatCOP } from '../../lib/formatCurrency';
import type { CatalogProduct } from '../../../domain/catalog';

type ProductCardProps = {
  product: CatalogProduct;
  featured?: boolean;
};

export default function ProductCard({ product, featured = false }: ProductCardProps) {
  const imageUrl = product.images?.[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5 }}
      className={featured ? 'col-span-1 sm:col-span-2' : ''}
    >
      <Link
        to={`/producto/${product.slug || product.id}`}
        className="group block"
      >
        <div className={`relative overflow-hidden rounded-2xl bg-secondary/30 ${
          featured ? 'aspect-[16/10]' : 'aspect-[4/5]'
        }`}>
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div aria-hidden="true" className="w-full h-full flex items-center justify-center text-muted-foreground/30">
              <span className="font-display text-4xl">✦</span>
            </div>
          )}
          {/* Light leak sweep effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000 ease-in-out" />

          {product.compare_at_price && product.compare_at_price > product.price && (
            <span className="absolute top-3 left-3 bg-accent text-accent-foreground text-xs font-bold px-3 py-1 rounded-full">
              -{Math.round((1 - product.price / product.compare_at_price) * 100)}%
            </span>
          )}
        </div>

        <div className="mt-4 space-y-1">
          <h3 className="font-display text-lg sm:text-xl font-medium text-foreground group-hover:text-primary transition-colors leading-tight">
            {product.name}
          </h3>
          {product.short_description && (
            <p className="text-sm text-muted-foreground line-clamp-1 font-body">
              {product.short_description}
            </p>
          )}
          <div className="flex items-center gap-2 pt-1">
            <span className="font-body text-base font-semibold text-primary">
              {formatCOP(product.price)}
            </span>
            {product.compare_at_price && product.compare_at_price > product.price && (
              <span className="font-body text-sm text-muted-foreground line-through">
                {formatCOP(product.compare_at_price)}
              </span>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}