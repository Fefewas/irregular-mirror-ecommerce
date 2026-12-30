import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ShippingRate, ShippingZoneName } from "../../domain/shipping";
import { useServices } from "../services";

const QUERY_KEY = ["shipping-rates"];

/** Departamentos con su trayecto y qué decir mientras no se tengan. */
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
      "No pudimos cargar los destinos de envío. Intenta de nuevo en un momento.";
  } else if (query.isPending) {
    // Sin conexión, React Query deja la consulta en pausa hasta que vuelva.
    unavailable =
      query.fetchStatus === "paused"
        ? "Sin conexión. Los destinos de envío se cargarán cuando vuelva internet."
        : "Cargando destinos de envío…";
  }

  return {
    rates: query.data ?? [],
    /** Mensaje si aún no hay destinos; null cuando `rates` ya es confiable. */
    unavailable,
    failed,
    reload: () => void query.refetch(),
    /** Guarda un trayecto y lo muestra sin depender de que la recarga funcione. */
    updateZone: async (department: string, zone: ShippingZoneName | null) => {
      const saved = await shipping.updateDepartmentZone(department, zone);
      queryClient.setQueryData<ShippingRate[]>(QUERY_KEY, (rates) =>
        rates?.map((rate) =>
          rate.department === saved.department ? saved : rate,
        ),
      );
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  };
}
