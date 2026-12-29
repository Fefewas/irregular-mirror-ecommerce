import React from "react";
import { Link } from "react-router-dom";
import { Button } from "../ui/button";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

/** Repite el contorno del espejo de la foto, en proporción a su caja (0 a 1). */
const SILHOUETTE =
  "M0.480 0.000C0.526 0.002 0.594 0.023 0.647 0.039C0.700 0.055 0.753 0.071 0.796 0.096C0.838 0.121 0.883 0.154 0.903 0.189C0.924 0.223 0.916 0.263 0.918 0.302C0.920 0.341 0.906 0.382 0.916 0.422C0.926 0.461 0.964 0.501 0.978 0.541C0.992 0.581 1.000 0.620 1.000 0.661C0.994 0.702 0.975 0.750 0.944 0.787C0.913 0.825 0.864 0.856 0.814 0.887C0.765 0.918 0.703 0.955 0.647 0.973C0.591 0.992 0.535 1.000 0.480 1.000C0.424 0.998 0.362 0.984 0.312 0.960C0.263 0.936 0.212 0.891 0.182 0.854C0.153 0.816 0.154 0.774 0.136 0.734C0.117 0.694 0.093 0.653 0.071 0.614C0.049 0.576 0.015 0.538 0.004 0.501C0.000 0.465 0.000 0.430 0.000 0.395C0.010 0.359 0.031 0.320 0.061 0.289C0.092 0.258 0.147 0.240 0.182 0.209C0.218 0.178 0.244 0.133 0.275 0.102C0.306 0.072 0.334 0.044 0.368 0.027C0.402 0.010 0.433 0.000 0.480 0.000Z";

export default function HeroSection({ heroImage }: { heroImage?: string }) {
  return (
    <section className="relative flex items-center overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-secondary/40 to-background" />

      {/* Decorative blobs */}
      <div className="absolute top-20 right-10 w-72 h-72 bg-accent/10 rounded-full blur-3xl" />
      <div className="absolute bottom-20 left-10 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full pt-28 pb-12 lg:pb-16">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="space-y-8"
          >
            <div className="space-y-4">
              <span className="inline-block font-body text-xs font-semibold uppercase tracking-[0.2em] text-accent">
                Espejos Decorativos
              </span>
              <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-semibold leading-[0.95] text-primary">
                Refleja tu
                <br />
                <span className="italic font-light">estilo único</span>
              </h1>
            </div>
            <p className="font-body text-lg text-muted-foreground max-w-md leading-relaxed">
              Espejos artesanales con diseños irregulares que transforman
              cualquier espacio. Fabricados con pasión en Colombia.
            </p>
            <div className="flex flex-wrap gap-4">
              <Button
                asChild
                className="h-12 px-8 bg-accent text-accent-foreground hover:bg-accent/90 rounded-full font-body font-semibold group"
              >
                <Link to="/catalogo">
                  Ver Catálogo
                  <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>
              <Button
                variant="outline"
                asChild
                className="h-12 px-8 rounded-full font-body border-primary/20 hover:bg-primary/5"
              >
                <Link to="/nosotros">Conoce más</Link>
              </Button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              duration: 1,
              delay: 0.2,
              ease: [0.25, 0.46, 0.45, 0.94],
            }}
            className="relative"
          >
            <svg aria-hidden="true" className="absolute h-0 w-0">
              <clipPath id="hero-silhouette" clipPathUnits="objectBoundingBox">
                <path d={SILHOUETTE} />
              </clipPath>
            </svg>
            {/* La sombra va en el contenedor: el recorte ocultaría una propia. */}
            <div className="aspect-[3/4] max-w-72 sm:max-w-sm lg:max-w-md mx-auto drop-shadow-2xl">
              <div className="w-full h-full [clip-path:url(#hero-silhouette)]">
                {heroImage ? (
                  <img
                    src={heroImage}
                    alt="Espejo decorativo de silueta irregular en una pared clara"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-accent/20 via-secondary to-primary/10" />
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
