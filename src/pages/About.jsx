import React from "react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

export default function About() {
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
            className="grid sm:grid-cols-3 gap-6"
          >
            {[
              { number: "100+", label: "Espejos vendidos" },
              { number: "32", label: "Departamentos" },
              { number: "100%", label: "Hecho en Colombia" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="text-center p-6 rounded-2xl bg-secondary/30"
              >
                <p className="font-display text-4xl font-bold text-accent">
                  {stat.number}
                </p>
                <p className="font-body text-sm text-muted-foreground mt-1">
                  {stat.label}
                </p>
              </div>
            ))}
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
