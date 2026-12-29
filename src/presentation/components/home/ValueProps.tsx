import React from "react";
import { Truck, Shield, Sparkles, Heart } from "lucide-react";
import { motion } from "framer-motion";
import { store } from "../../content/store";

const props = [
  {
    icon: Sparkles,
    title: "Diseño Único",
    desc: "Cada espejo es una pieza artesanal con carácter propio.",
  },
  {
    icon: Truck,
    title: "Envío Nacional",
    desc: `Entrega en ${store.deliveryTime} con empaque protector.`,
  },
  {
    icon: Shield,
    title: "Pago Seguro",
    desc: "Transacciones protegidas con Wompi.",
  },
  {
    icon: Heart,
    title: "Hecho en Colombia",
    desc: "Fabricados con materiales de alta calidad y amor.",
  },
];

export default function ValueProps() {
  return (
    <section className="py-20 bg-secondary/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {props.map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="text-center space-y-3"
            >
              <div className="inline-flex w-12 h-12 rounded-2xl bg-accent/10 items-center justify-center">
                <item.icon className="w-5 h-5 text-accent" />
              </div>
              <h3 className="font-display text-lg font-semibold text-primary">
                {item.title}
              </h3>
              <p className="font-body text-sm text-muted-foreground leading-relaxed">
                {item.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
