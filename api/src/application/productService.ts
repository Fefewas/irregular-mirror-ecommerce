import { conflict, invalidRequest, notFound } from "../domain/errors";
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

function productNotFound() {
  return notFound("PRODUCT_NOT_FOUND", "Producto no encontrado.");
}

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
      throw productNotFound();
    }
    return product;
  }

  async create(data: ProductInsert): Promise<ProductRow> {
    if (data.slug) {
      const exists = await this.products.findBySlug(data.slug);
      if (exists) {
        throw conflict(
          "PRODUCT_SLUG_TAKEN",
          "Ya existe un producto con ese slug.",
        );
      }
    }
    await this.assertCategoryExists(data.category_id);
    return this.products.create(data);
  }

  async update(id: string, data: Partial<ProductInsert>): Promise<ProductRow> {
    const product = await this.products.findById(id);
    if (!product) throw productNotFound();
    await this.assertCategoryExists(data.category_id);
    return this.products.update(id, data);
  }

  async delete(id: string): Promise<void> {
    const product = await this.products.findById(id);
    if (!product) throw productNotFound();
    await this.products.delete(id);
  }

  private async assertCategoryExists(
    categoryId: string | null | undefined,
  ): Promise<void> {
    if (!categoryId) return;
    const category = await this.categories.findById(categoryId);
    if (!category) {
      throw invalidRequest(
        "INVALID_CATEGORY",
        "La categoria especificada no existe.",
      );
    }
  }
}
