import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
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
import { formatCOP } from "../lib/formatCurrency";
import { ChevronLeft, Loader2 } from "lucide-react";
import { errorMessage } from "../lib/errorMessage";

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

import { cartTotal } from "../../domain/cart";
import { useServices } from "../services";

export default function Checkout() {
  const { cart, placeOrder } = useServices();
  const [items, setItems] = useState(() => cart.items());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    return cart.subscribe(() => {
      setItems(cart.items());
    });
  }, [cart]);

  // Al volver atrás desde Wompi el navegador puede restaurar la página ocupada.
  useEffect(() => {
    const release = () => setSubmitting(false);
    window.addEventListener("pageshow", release);
    return () => window.removeEventListener("pageshow", release);
  }, []);

  const subtotal = cartTotal(items);

  const shipping = 0;
  const total = subtotal + shipping;

  const handleChange = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (items.length === 0) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // Si todo va bien, el navegador sale hacia Wompi: el botón sigue ocupado.
      await placeOrder({ ...form });
    } catch (err) {
      setError(
        errorMessage(
          err,
          "No fue posible crear el pedido. Intenta nuevamente.",
        ),
      );
      setSubmitting(false);
    }
  };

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
                  <Label htmlFor="customer_name" className="font-body">Nombre completo *</Label>
                  <Input
                    id="customer_name"
                    autoComplete="name"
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
                    <Label htmlFor="customer_email" className="font-body">Correo electrónico *</Label>
                    <Input
                      id="customer_email"
                      autoComplete="email"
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
                    <Label htmlFor="customer_phone" className="font-body">Teléfono *</Label>
                    <Input
                      id="customer_phone"
                      autoComplete="tel"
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
                  <Label htmlFor="shipping_address" className="font-body">Dirección *</Label>
                  <Input
                    id="shipping_address"
                    autoComplete="street-address"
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
                    <Label htmlFor="shipping_city" className="font-body">Ciudad *</Label>
                    <Input
                      id="shipping_city"
                      autoComplete="address-level2"
                      required
                      value={form.shipping_city}
                      onChange={(e) =>
                        handleChange("shipping_city", e.target.value)
                      }
                      className="mt-1.5 rounded-xl"
                    />
                  </div>
                  <div>
                    <Label htmlFor="shipping_department" className="font-body">Departamento *</Label>
                    <Select
                      value={form.shipping_department}
                      onValueChange={(v) =>
                        handleChange("shipping_department", v)
                      }
                    >
                      <SelectTrigger id="shipping_department" className="mt-1.5 rounded-xl">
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
                  <Label htmlFor="shipping_notes" className="font-body">Notas de envío (opcional)</Label>
                  <Textarea
                    id="shipping_notes"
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

                {error && (
                  <p role="alert" className="text-sm text-destructive font-body">
                    {error}
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 bg-accent text-accent-foreground hover:bg-accent/90 rounded-full font-body font-semibold"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  Ir a pagar
                </Button>
                <p className="text-xs text-muted-foreground text-center font-body">
                  Pagarás de forma segura en Wompi.
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
