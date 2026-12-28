import { apiFetch } from "./client";

export function getCategories() {
  return apiFetch("/categories").then((response) => response.data);
}

export function getCategory(slug) {
  return apiFetch(`/categories/${slug}`).then((response) => response.data);
}

export function createCategory(data) {
  return apiFetch("/categories", {
    method: "POST",
    body: JSON.stringify(data),
  }).then((response) => response.data);
}

export function updateCategory(id, data) {
  return apiFetch(`/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  }).then((response) => response.data);
}

export function deleteCategory(id) {
  return apiFetch(`/categories/${id}`, {
    method: "DELETE",
    body: JSON.stringify(data),
  }).then((response) => response.data);
}
