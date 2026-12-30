import { useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ShippingConfig,
  ShippingSettings,
  ShippingZoneName,
  ShippingZoneTariff,
} from "../../domain/shipping";
import { useServices } from "../services";

const QUERY_KEY = ["shipping-config"];

/** Tarifas por trayecto y ajustes de la fórmula. Solo para el panel. */
export function useShippingConfig() {
  const { shipping } = useServices();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => shipping.getConfig(),
  });

  /** Muestra lo guardado sin depender de que la recarga funcione. */
  const store = (change: (config: ShippingConfig) => ShippingConfig) => {
    queryClient.setQueryData<ShippingConfig>(
      QUERY_KEY,
      (config) => config && change(config),
    );
    void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
  };

  return {
    config: query.data,
    failed: query.isLoadingError,
    reloadFailed: query.isRefetchError,
    updateZone: async (zone: ShippingZoneName, tariff: ShippingZoneTariff) => {
      const saved = await shipping.updateZone(zone, tariff);
      store((config) => ({
        ...config,
        zones: config.zones.map((item) => (item.zone === zone ? saved : item)),
      }));
    },
    updateSettings: async (settings: ShippingSettings) => {
      const saved = await shipping.updateSettings(settings);
      store((config) => ({ ...config, settings: saved }));
    },
  };
}
