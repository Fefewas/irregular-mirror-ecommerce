import React from "react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { usePageMeta } from "../hooks/usePageMeta";

export default function About() {
  usePageMeta(
    "Nosotros",
    "Conoce Irregular Mirror: espejos decorativos de formas orgánicas, elaborados en Colombia con técnicas artesanales.",
  );
  return (
    <div className="pt-24 pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <span className="font-body text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            Nuestra Historia
          </span>
          <h1 className="font-display text-5xl sm:text-6xl font-semibold text-primary mt-2">
            Nosotros
          </h1>
        </motion.div>

        <div className="space-y-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="space-y-6"
          >
            <h2 className="font-display text-3xl font-semibold text-primary">
              Más que espejos,
              <br />
              <span className="italic font-light">piezas de arte</span>
            </h2>
            <p className="font-body text-muted-foreground text-lg leading-relaxed">
              En Irregular Mirror creemos que cada espacio merece un toque de
              originalidad. Nuestros espejos decorativos rompen con lo
              convencional, con formas orgánicas e irregulares que convierten
              cualquier pared en una declaración de estilo.
            </p>
            <p className="font-body text-muted-foreground text-lg leading-relaxed">
              Cada pieza es cuidadosamente elaborada en Colombia, utilizando
              materiales de alta calidad y técnicas artesanales que garantizan
              un producto único. No hay dos espejos iguales — y así es como nos
              gusta.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center pt-8"
          >
            <Button
              asChild
              className="h-12 px-8 rounded-full bg-accent text-accent-foreground hover:bg-accent/90 font-body font-semibold group"
            >
              <Link to="/catalogo">
                Explorar Catálogo
                <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </Button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
