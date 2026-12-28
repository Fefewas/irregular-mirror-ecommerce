import React from "react";
import { Link } from "react-router-dom";
import { Button } from "../ui/button";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

export default function HeroSection({ heroImage }: { heroImage?: string }) {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-secondary/40 to-background" />

      {/* Decorative blobs */}
      <div className="absolute top-20 right-10 w-72 h-72 bg-accent/10 rounded-full blur-3xl" />
      <div className="absolute bottom-20 left-10 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-32">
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
            {/* Irregular mirror shape mask */}
            <div className="relative aspect-[3/4] max-w-lg mx-auto">
              <div className="w-full h-full rounded-[40%_60%_55%_45%/55%_40%_60%_45%] overflow-hidden shadow-2xl shadow-primary/10">
                {heroImage ? (
                  <img
                    src={heroImage}
                    alt="Espejo decorativo Irregular Mirror"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-accent/20 via-secondary to-primary/10" />
                )}
              </div>
              {/* Glass reflection accent */}
              <div className="absolute top-8 left-8 right-8 bottom-8 rounded-[40%_60%_55%_45%/55%_40%_60%_45%] border border-white/20 pointer-events-none" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
