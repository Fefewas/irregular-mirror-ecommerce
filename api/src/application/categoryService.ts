import type { CategoryInsert, CategoryRow } from "../domain/catalog";
import type { CategoryRepository } from "./ports/repositories";

export class CategoryService {
  constructor(private readonly categories: CategoryRepository) {}

  async getAll(): Promise<CategoryRow[]> {
    return this.categories.findAll();
  }

  async create(data: CategoryInsert): Promise<CategoryRow> {
    const exists = await this.categories.findBySlug(data.slug);
    if (exists) throw new Error("Ya existe una categoria con ese slug.");
    return this.categories.create(data);
  }

  async update(id: string, data: Partial<CategoryInsert>): Promise<CategoryRow> {
    const category = await this.categories.findById(id);
    if (!category) throw new Error("Categoria no encontrada.");
    return this.categories.update(id, data);
  }

  async delete(id: string): Promise<void> {
    const category = await this.categories.findById(id);
    if (!category) throw new Error("Categoria no encontrada.");
    await this.categories.delete(id);
  }
}
