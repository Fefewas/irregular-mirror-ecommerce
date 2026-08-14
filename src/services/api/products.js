import { apiFetch } from "./client";

export function getProducts(params = {}) {
  const searchParams = new URLSearchParams();

  if (params.category) {
    searchParams.append("category", params.category);
  }

  if (params.shape) {
    searchParams.append("shape", params.shape);
  }

  if (params.sort) {
    searchParams.append("sort", params.sort);
  }

  if (params.featured !== undefined) {
    searchParams.append("featured", params.featured);
  }
  if (params.active !== undefined) {
    searchParams.append("active", params.active);
  }
  const query = searchParams.toString();

  return apiFetch(`/products${query ? `?${query}` : ""}`).then(
    (response) => response.data,
  );
}

export function getProduct(slug) {
  return apiFetch(`/products/${slug}`).then((response) => response.data);
}

export function createProduct(data) {
  return apiFetch("/products", {
    method: "POST",
    body: JSON.stringify(data),
  }).then((response) => response.data);
}

export function updateProduct(id, data) {
  return apiFetch(`/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  }).then((response) => response.data);
}

export function deleteProduct(id) {
  return apiFetch(`/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ is_deleted = true})
  }).then((response) => response.data)
}
