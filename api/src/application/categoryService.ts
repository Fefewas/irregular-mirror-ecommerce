import { conflict, notFound } from "../domain/errors";
import type { CategoryInsert, CategoryRow } from "../domain/catalog";
import type { CategoryRepository } from "./ports/repositories";

function categoryNotFound() {
  return notFound("CATEGORY_NOT_FOUND", "Categoria no encontrada.");
}

export class CategoryService {
  constructor(private readonly categories: CategoryRepository) {}

  async getAll(): Promise<CategoryRow[]> {
    return this.categories.findAll();
  }

  async create(data: CategoryInsert): Promise<CategoryRow> {
    const exists = await this.categories.findBySlug(data.slug);
    if (exists) {
      throw conflict(
        "CATEGORY_SLUG_TAKEN",
        "Ya existe una categoria con ese slug.",
      );
    }
    return this.categories.create(data);
  }

  async update(id: string, data: Partial<CategoryInsert>): Promise<CategoryRow> {
    const category = await this.categories.findById(id);
    if (!category) throw categoryNotFound();
    return this.categories.update(id, data);
  }

  async delete(id: string): Promise<void> {
    const category = await this.categories.findById(id);
    if (!category) throw categoryNotFound();
    await this.categories.delete(id);
  }
}
