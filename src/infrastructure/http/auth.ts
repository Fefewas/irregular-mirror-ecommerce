import { apiFetch } from "./client";

export function login(data) {
  return apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  }).then((response) => response.data);
}
