import type { ShippingGateway } from "../../application/ports";
import type { ShippingRate } from "../../domain/shipping";
import type { ApiResponse } from "./apiResponse";
import { apiFetch } from "./client";

export const shippingGateway: ShippingGateway = {
  list() {
    return apiFetch<ApiResponse<ShippingRate[]>>("/shipping-rates").then(
      (response) => response.data,
    );
  },

  updateCost(department: string, cost: number | null) {
    return apiFetch<ApiResponse<ShippingRate>>(
      `/shipping-rates/${encodeURIComponent(department)}`,
      { method: "PUT", auth: true, body: JSON.stringify({ cost }) },
    ).then((response) => response.data);
  },
};
