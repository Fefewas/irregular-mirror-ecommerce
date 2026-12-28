import type { CategoryGateway } from "../../application/ports";
import type {
  Category,
  CategoryInput,
} from "../../domain/catalog";
import type { ApiResponse } from "./apiResponse";
import { apiFetch } from "./client";

export const categoryGateway: CategoryGateway = {
  list() {
    return apiFetch<ApiResponse<Category[]>>("/categories").then(
      (response) => response.data,
    );
  },

  create(data: CategoryInput) {
    return apiFetch<ApiResponse<Category>>("/categories", {
      method: "POST",
      auth: true,
      body: JSON.stringify(data),
    }).then((response) => response.data);
  },

  update(id: string, data: CategoryInput) {
    return apiFetch<ApiResponse<Category>>(`/categories/${id}`, {
      method: "PUT",
      auth: true,
      body: JSON.stringify(data),
    }).then((response) => response.data);
  },

  async remove(id: string): Promise<void> {
    // La API expone el borrado lógico como PATCH y responde 204.
    await apiFetch(`/categories/${id}`, { method: "PATCH", auth: true });
  },
};
