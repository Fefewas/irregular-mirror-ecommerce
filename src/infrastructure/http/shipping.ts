import type { ShippingGateway } from "../../application/ports";
import type {
  ShippingConfig,
  ShippingRate,
  ShippingSettings,
  ShippingZone,
} from "../../domain/shipping";
import type { ApiResponse } from "./apiResponse";
import { apiFetch } from "./client";

const put = <T>(endpoint: string, body: object) =>
  apiFetch<ApiResponse<T>>(endpoint, {
    method: "PUT",
    auth: true,
    body: JSON.stringify(body),
  }).then((response) => response.data);

export const shippingGateway: ShippingGateway = {
  list() {
    return apiFetch<ApiResponse<ShippingRate[]>>("/shipping-rates").then(
      (response) => response.data,
    );
  },

  updateDepartmentZone(department, zone) {
    return put<ShippingRate>(
      `/shipping-rates/${encodeURIComponent(department)}`,
      { zone },
    );
  },

  quote(input) {
    return apiFetch<ApiResponse<{ cost: number }>>("/shipping-quote", {
      method: "POST",
      body: JSON.stringify(input),
    }).then((response) => response.data.cost);
  },

  getConfig() {
    return apiFetch<ApiResponse<ShippingConfig>>("/shipping-settings", {
      auth: true,
    }).then((response) => response.data);
  },

  updateZone(zone, tariff) {
    return put<ShippingZone>(`/shipping-settings/zones/${zone}`, tariff);
  },

  updateSettings(settings) {
    return put<ShippingSettings>("/shipping-settings", settings);
  },
};
