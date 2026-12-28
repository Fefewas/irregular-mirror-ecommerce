import type {
  ProductFilters,
  ProductInsert,
  ProductRow,
  ProductWithCategory,
} from "../domain/catalog";
import type {
  CategoryRepository,
  ProductRepository,
} from "./ports/repositories";

export class ProductService {
  constructor(
    private readonly products: ProductRepository,
    private readonly categories: CategoryRepository,
  ) {}

  async getAll(filters: ProductFilters): Promise<ProductWithCategory[]> {
    return this.products.findWithFilters(filters);
  }

  async getBySlug(slug: string): Promise<ProductWithCategory> {
    const product = await this.products.findBySlug(slug);
    if (!product || product.is_deleted) {
      throw new Error("Producto no encontrado.");
    }
    return product;
  }

  async create(data: ProductInsert): Promise<ProductRow> {
    if (data.slug) {
      const exists = await this.products.findBySlug(data.slug);
      if (exists) throw new Error("Ya existe un producto con ese slug.");
    }
    await this.assertCategoryExists(data.category_id);
    return this.products.create(data);
  }

  async update(id: string, data: Partial<ProductInsert>): Promise<ProductRow> {
    const product = await this.products.findById(id);
    if (!product) throw new Error("Producto no encontrado.");
    await this.assertCategoryExists(data.category_id);
    return this.products.update(id, data);
  }

  async delete(id: string): Promise<void> {
    const product = await this.products.findById(id);
    if (!product) throw new Error("Producto no encontrado.");
    await this.products.delete(id);
  }

  private async assertCategoryExists(
    categoryId: string | null | undefined,
  ): Promise<void> {
    if (!categoryId) return;
    const category = await this.categories.findById(categoryId);
    if (!category) throw new Error("La categoria especificada no existe.");
  }
}
