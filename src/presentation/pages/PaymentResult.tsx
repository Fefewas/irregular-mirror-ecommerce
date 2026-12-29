import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle, Clock, Loader2, XCircle } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "../components/ui/button";
import { usePageMeta } from "../hooks/usePageMeta";
import { useServices } from "../services";

const POLL_MS = 4000;

export default function PaymentResult() {
  usePageMeta("Resultado del pago");
  const { payments, cart } = useServices();
  const [params] = useSearchParams();
  const id = params.get("id");

  const { data, isError, refetch } = useQuery({
    queryKey: ["payment", id],
    queryFn: () => payments.getResult(id ?? ""),
    enabled: Boolean(id),
    refetchInterval: (query) =>
      query.state.data?.status === "PENDING" ? POLL_MS : false,
  });

  const approved = data?.status === "APPROVED";
  useEffect(() => {
    if (approved) cart.clear();
  }, [approved, cart]);

  let icon = <Loader2 className="w-10 h-10 animate-spin text-accent" />;
  let title = "Consultando tu pago";
  let message = "Esto puede tardar unos segundos.";
  let action = null;

  if (!id || isError) {
    icon = <XCircle className="w-10 h-10 text-destructive" />;
    title = "No pudimos consultar el pago";
    message = id
      ? "Si ya pagaste, no vuelvas a pagar. Intenta consultar de nuevo."
      : "El enlace no incluye una transacción.";
    action = id ? (
      <Button className="rounded-full" onClick={() => void refetch()}>
        Consultar de nuevo
      </Button>
    ) : null;
  } else if (approved) {
    icon = <CheckCircle className="w-10 h-10 text-accent" />;
    title = "¡Pago aprobado!";
    message = `Recibimos el pago del pedido ${data.reference}.`;
  } else if (data?.status === "PENDING") {
    icon = <Clock className="w-10 h-10 text-accent" />;
    title = "Tu pago está en proceso";
    message = `Pedido ${data.reference}. No vuelvas a pagar: actualizaremos esta página.`;
  } else if (data) {
    icon = <XCircle className="w-10 h-10 text-destructive" />;
    title = "El pago no se completó";
    message = "No se hizo el cobro. Tu carrito sigue guardado.";
    action = (
      <Button asChild className="rounded-full">
        <Link to="/checkout">Intentar de nuevo</Link>
      </Button>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center pt-20 pb-20">
      <div
        role="status"
        className="text-center space-y-6 max-w-md mx-auto px-4"
      >
        <div className="flex justify-center" aria-hidden="true">
          {icon}
        </div>
        <h1 className="font-display text-3xl font-semibold text-primary">
          {title}
        </h1>
        <p className="font-body text-muted-foreground">{message}</p>
        {action}
        <p>
          <Link to="/catalogo" className="text-sm text-accent font-body">
            Volver al catálogo
          </Link>
        </p>
      </div>
    </div>
  );
}
