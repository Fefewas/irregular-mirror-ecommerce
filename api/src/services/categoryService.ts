import type { CategoryInsert, CategoryRow } from "../types/catalog";
import categoryRepository = require("../repositories/categoryRepository");

class CategoryService {
  async getAll(): Promise<CategoryRow[]> {
    return categoryRepository.findAll();
  }

  async create(data: CategoryInsert): Promise<CategoryRow> {
    const exists = await categoryRepository.findBySlug(data.slug);
    if (exists) throw new Error("Ya existe una categoria con ese slug.");
    return categoryRepository.create(data);
  }

  async update(id: string, data: Partial<CategoryInsert>): Promise<CategoryRow> {
    const category = await categoryRepository.findById(id);
    if (!category) throw new Error("Categoria no encontrada.");
    return categoryRepository.update(id, data);
  }

  async delete(id: string): Promise<void> {
    const category = await categoryRepository.findById(id);
    if (!category) throw new Error("Categoria no encontrada.");
    await categoryRepository.delete(id);
  }
}

export = new CategoryService();
