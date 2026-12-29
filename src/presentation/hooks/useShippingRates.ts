import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ShippingRate } from "../../domain/shipping";
import { useServices } from "../services";

const QUERY_KEY = ["shipping-rates"];

/** Tarifas de envío y qué decir mientras no se tengan. */
export function useShippingRates() {
  const { shipping } = useServices();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => shipping.list(),
  });
  // Con datos en caché, una recarga fallida no es motivo para ocultarlos.
  const failed = query.isLoadingError;

  let unavailable: string | null = null;
  if (failed) {
    unavailable =
      "No pudimos cargar las tarifas de envío. Intenta de nuevo en un momento.";
  } else if (query.isPending) {
    // Sin conexión, React Query deja la consulta en pausa hasta que vuelva.
    unavailable =
      query.fetchStatus === "paused"
        ? "Sin conexión. Las tarifas de envío se cargarán cuando vuelva internet."
        : "Cargando tarifas de envío…";
  }

  return {
    rates: query.data ?? [],
    /** Mensaje si aún no hay tarifas; null cuando `rates` ya es confiable. */
    unavailable,
    failed,
    reloadFailed: query.isRefetchError,
    reload: () => void query.refetch(),
    /** Guarda una tarifa y la muestra sin depender de que la recarga funcione. */
    updateCost: async (department: string, cost: number | null) => {
      const saved = await shipping.updateCost(department, cost);
      queryClient.setQueryData<ShippingRate[]>(QUERY_KEY, (rates) =>
        rates?.map((rate) =>
          rate.department === saved.department ? saved : rate,
        ),
      );
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  };
}
