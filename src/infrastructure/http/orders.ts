import { apiFetch } from "./client";

export function getOrders() {
  return apiFetch("/orders").then((response) => response.data);
}

export function getOrder(id) {
  return apiFetch(`/orders/${id}`).then((response) => response.data);
}

export function createOrder(orderData) {
  return apiFetch("/orders", {
    method: "POST",
    body: JSON.stringify(orderData),
  });
}

export function updateOrderStatus(id, status) {
  return apiFetch(`/orders/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  }).then((response) => response.data);
}
