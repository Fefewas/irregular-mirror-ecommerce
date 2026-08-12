import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  getCartItems,
  clearCart,
  getCartTotal,
  subscribeToCart,
} from "../lib/cartStore";
import { formatCOP } from "../lib/formatCurrency";
import { ChevronLeft, Loader2, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { createOrder } from "../services/api/orders";

const DEPARTMENTS = [
  "Amazonas",
  "Antioquia",
  "Arauca",
  "Atlántico",
  "Bogotá D.C.",
  "Bolívar",
  "Boyacá",
  "Caldas",
  "Caquetá",
  "Casanare",
  "Cauca",
  "Cesar",
  "Chocó",
  "Córdoba",
  "Cundinamarca",
  "Guainía",
  "Guaviare",
  "Huila",
  "La Guajira",
  "Magdalena",
  "Meta",
  "Nariño",
  "Norte de Santander",
  "Putumayo",
  "Quindío",
  "Risaralda",
  "San Andrés",
  "Santander",
  "Sucre",
  "Tolima",
  "Valle del Cauca",
  "Vaupés",
  "Vichada",
];

export default function Checkout() {
  const navigate = useNavigate();

  const [items, setItems] = useState(getCartItems());
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  const [form, setForm] = useState({
    customer_name: "",
    customer_email: "",
    customer_phone: "",
    shipping_address: "",
    shipping_city: "",
    shipping_department: "",
    shipping_notes: "",
  });

  useEffect(() => {
    return subscribeToCart(() => {
      setItems(getCartItems());
    });
  }, []);

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  const shipping = 0;
  const total = subtotal + shipping;

  const handleChange = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (items.length === 0) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const orderData = {
        customer_name: form.customer_name,
        customer_email: form.customer_email,
        customer_phone: form.customer_phone,

        shipping_address: form.shipping_address,
        shipping_city: form.shipping_city,
        shipping_department: form.shipping_department,
        shipping_notes: form.shipping_notes,

        items: items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
        })),
      };

      console.log("ENVIANDO PEDIDO:", orderData);

      const response = await createOrder(orderData);

      console.log("PEDIDO CREADO:", response);

      setSuccess(true);
    } catch (err) {
      console.error("ERROR CREANDO PEDIDO:", err);

      setError(
        err.message || "No fue posible crear el pedido. Intenta nuevamente.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center pt-20 pb-20">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-6 max-w-md mx-auto px-4"
        >
          <div className="w-20 h-20 rounded-full bg-accent/10 flex items-center justify-center mx-auto">
            <CheckCircle className="w-10 h-10 text-accent" />
          </div>

          <h1 className="font-display text-4xl font-semibold text-primary">
            ¡Pedido Recibido!
          </h1>

          <p className="font-body text-muted-foreground leading-relaxed">
            Hemos recibido tu pedido exitosamente. Te contactaremos pronto para
            confirmar los detalles del envío y el pago.
          </p>

          <Button
            asChild
            className="rounded-full font-body bg-accent text-accent-foreground hover:bg-accent/90"
          >
            <Link to="/">Volver al Inicio</Link>
          </Button>
        </motion.div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 pt-20">
        <h2 className="font-display text-3xl text-primary">
          Tu carrito está vacío
        </h2>

        <Button asChild variant="outline" className="rounded-full font-body">
          <Link to="/catalogo">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Ir al catálogo
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ...tu frontend existente... */}

        <form onSubmit={handleSubmit}>
          <div className="grid lg:grid-cols-5 gap-10">
            {/* Form */}
            <div className="lg:col-span-3 space-y-6">
              <div className="space-y-4">
                <h2 className="font-display text-2xl font-semibold text-primary">
                  Información de Envío
                </h2>

                <div>
                  <Label className="font-body">Nombre completo *</Label>
                  <Input
                    required
                    value={form.customer_name}
                    onChange={(e) =>
                      handleChange("customer_name", e.target.value)
                    }
                    className="mt-1.5 rounded-xl"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="font-body">Correo electrónico *</Label>
                    <Input
                      type="email"
                      required
                      value={form.customer_email}
                      onChange={(e) =>
                        handleChange("customer_email", e.target.value)
                      }
                      className="mt-1.5 rounded-xl"
                    />
                  </div>
                  <div>
                    <Label className="font-body">Teléfono *</Label>
                    <Input
                      type="tel"
                      required
                      value={form.customer_phone}
                      onChange={(e) =>
                        handleChange("customer_phone", e.target.value)
                      }
                      className="mt-1.5 rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <Label className="font-body">Dirección *</Label>
                  <Input
                    required
                    value={form.shipping_address}
                    onChange={(e) =>
                      handleChange("shipping_address", e.target.value)
                    }
                    className="mt-1.5 rounded-xl"
                    placeholder="Calle, número, barrio, etc."
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="font-body">Ciudad *</Label>
                    <Input
                      required
                      value={form.shipping_city}
                      onChange={(e) =>
                        handleChange("shipping_city", e.target.value)
                      }
                      className="mt-1.5 rounded-xl"
                    />
                  </div>
                  <div>
                    <Label className="font-body">Departamento *</Label>
                    <Select
                      value={form.shipping_department}
                      onValueChange={(v) =>
                        handleChange("shipping_department", v)
                      }
                    >
                      <SelectTrigger className="mt-1.5 rounded-xl">
                        <SelectValue placeholder="Seleccionar" />
                      </SelectTrigger>
                      <SelectContent>
                        {DEPARTMENTS.map((d) => (
                          <SelectItem key={d} value={d}>
                            {d}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label className="font-body">Notas de envío (opcional)</Label>
                  <Textarea
                    value={form.shipping_notes}
                    onChange={(e) =>
                      handleChange("shipping_notes", e.target.value)
                    }
                    className="mt-1.5 rounded-xl"
                    placeholder="Instrucciones especiales de entrega..."
                    rows={3}
                  />
                </div>
              </div>
            </div>

            {/* Summary */}
            <div className="lg:col-span-2">
              <div className="sticky top-28 rounded-2xl bg-secondary/30 border border-border/50 p-6 space-y-5">
                <h3 className="font-display text-xl font-semibold text-primary">
                  Resumen
                </h3>

                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.product_id} className="flex gap-3">
                      {item.image_url && (
                        <img
                          src={item.image_url}
                          alt=""
                          className="w-14 h-14 rounded-lg object-cover"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium font-body truncate">
                          {item.product_name}
                        </p>
                        <p className="text-xs text-muted-foreground font-body">
                          x{item.quantity}
                        </p>
                      </div>
                      <p className="text-sm font-semibold font-body">
                        {formatCOP(item.price * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="border-t border-border pt-4 space-y-2">
                  <div className="flex justify-between text-sm font-body">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatCOP(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-body">
                    <span className="text-muted-foreground">Envío</span>
                    <span className="text-accent text-xs">Por confirmar</span>
                  </div>
                  <div className="flex justify-between text-lg font-semibold font-body pt-2 border-t border-border">
                    <span>Total</span>
                    <span>{formatCOP(total)}</span>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 bg-accent text-accent-foreground hover:bg-accent/90 rounded-full font-body font-semibold"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  Confirmar Pedido
                </Button>
                <p className="text-xs text-muted-foreground text-center font-body">
                  Te contactaremos para coordinar el pago y envío
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
