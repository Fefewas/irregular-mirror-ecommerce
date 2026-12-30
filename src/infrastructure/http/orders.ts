import type { OrderGateway } from "../../application/ports";
import type {
  CreateOrderInput,
  CreateOrderResult,
  Order,
  OrderDetailsInput,
  OrderShipment,
  OrderStatus,
} from "../../domain/order";
import type { ApiResponse } from "./apiResponse";
import { apiFetch } from "./client";

export const orderGateway: OrderGateway = {
  list() {
    return apiFetch<ApiResponse<Order[]>>("/orders", { auth: true }).then(
      (response) => response.data,
    );
  },

  create(orderData: CreateOrderInput) {
    return apiFetch<ApiResponse<CreateOrderResult>>("/orders", {
      method: "POST",
      body: JSON.stringify(orderData),
    }).then((response) => response.data);
  },

  updateStatus(id: string, status: OrderStatus, shipment?: OrderShipment) {
    return apiFetch<ApiResponse<Order>>(`/orders/${id}/status`, {
      method: "PATCH",
      auth: true,
      body: JSON.stringify({ status, ...shipment }),
    }).then((response) => response.data);
  },

  updateDetails(id: string, details: OrderDetailsInput) {
    return apiFetch<ApiResponse<Order>>(`/orders/${id}`, {
      method: "PATCH",
      auth: true,
      body: JSON.stringify(details),
    }).then((response) => response.data);
  },
};
