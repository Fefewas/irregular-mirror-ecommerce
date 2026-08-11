import { apiFetch } from "./client";

export function getCategories() {
  return apiFetch("/categories").then((response) => response.data);
}

export function getCategory(slug) {
  return apiFetch(`/categories/${slug}`).then((response) => response.data);
}
