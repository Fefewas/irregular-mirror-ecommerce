import type { ProductGateway } from "../../application/ports";
import type {
  CatalogProduct,
  Product,
  ProductInput,
} from "../../domain/catalog";
import type { ApiResponse } from "./apiResponse";
import { apiFetch } from "./client";

export const productGateway: ProductGateway = {
  list(params = {}) {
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
      searchParams.append("featured", String(params.featured));
    }
    if (params.active !== undefined) {
      searchParams.append("active", String(params.active));
    }
    const query = searchParams.toString();

    return apiFetch<ApiResponse<CatalogProduct[]>>(
      `/products${query ? `?${query}` : ""}`,
    ).then((response) => response.data);
  },

  create(data: ProductInput) {
    return apiFetch<ApiResponse<Product>>("/products", {
      method: "POST",
      auth: true,
      body: JSON.stringify(data),
    }).then((response) => response.data);
  },

  update(id: string, data: ProductInput) {
    return apiFetch<ApiResponse<Product>>(`/products/${id}`, {
      method: "PUT",
      auth: true,
      body: JSON.stringify(data),
    }).then((response) => response.data);
  },

  uploadImage(file: File) {
    const body = new FormData();
    body.append("image", file);
    return apiFetch<ApiResponse<{ url: string }>>("/products/upload-image", {
      method: "POST",
      auth: true,
      body,
    }).then((response) => response.data.url);
  },

  async remove(id: string): Promise<void> {
    await apiFetch(`/products/${id}`, {
      method: "PATCH",
      auth: true,
      body: JSON.stringify({ is_deleted: true }),
    });
  },
};
