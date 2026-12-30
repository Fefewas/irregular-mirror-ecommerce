import { useQuery } from "@tanstack/react-query";
import type { CartItem } from "../../domain/cart";
import { errorMessage } from "../lib/errorMessage";
import { useServices } from "../services";

/** Costo de envío del carrito a un departamento; "" mientras no se elija. */
export function useShippingQuote(department: string, cart: CartItem[]) {
  const { shipping } = useServices();
  const items = cart.map(({ product_id, quantity }) => ({
    product_id,
    quantity,
  }));
  const query = useQuery({
    queryKey: ["shipping-quote", department, items],
    queryFn: () => shipping.quote({ department, items }),
    enabled: department !== "" && items.length > 0,
    // Casi siempre es una respuesta definitiva (sin cobertura, sin stock):
    // se muestra enseguida y se ofrece reintentar.
    retry: false,
  });

  // Tras un error no se usa un costo anterior: pudo dejar de ser válido.
  const failed = query.isError;
  let unavailable: string | null = null;
  if (failed) {
    unavailable = errorMessage(
      query.error,
      "No pudimos calcular el envío. Intenta de nuevo en un momento.",
    );
  } else if (query.isPending) {
    unavailable =
      query.fetchStatus === "paused"
        ? "Sin conexión. Calcularemos el envío cuando vuelva internet."
        : "Calculando el envío…";
  }

  return {
    cost: failed ? undefined : query.data,
    /** Por qué no hay costo; null cuando `cost` es confiable. */
    unavailable,
    failed,
    reload: () => void query.refetch(),
  };
}
