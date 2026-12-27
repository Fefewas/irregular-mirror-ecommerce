import type {
  ProductFilters,
  ProductInsert,
  ProductRow,
  ProductWithCategory,
} from "../types/catalog";
import categoryRepository = require("../repositories/categoryRepository");
import productRepository = require("../repositories/productRepository");

class ProductService {
  async getAll(filters: ProductFilters): Promise<ProductWithCategory[]> {
    return productRepository.findWithFilters(filters);
  }

  async getBySlug(slug: string): Promise<ProductWithCategory> {
    const product = await productRepository.findBySlug(slug);
    if (!product) throw new Error("Producto no encontrado.");
    return product;
  }

  async create(data: ProductInsert): Promise<ProductRow> {
    if (data.slug) {
      const exists = await productRepository.findBySlug(data.slug);
      if (exists) throw new Error("Ya existe un producto con ese slug.");
    }

    if (data.category_id) {
      const category = await categoryRepository.findById(data.category_id);
      if (!category) {
        throw new Error("La categoria especificada no existe.");
      }
    }

    return productRepository.create(data);
  }

  async update(
    id: string,
    data: Partial<ProductInsert>,
  ): Promise<ProductRow> {
    const product = await productRepository.findById(id);
    if (!product) throw new Error("Producto no encontrado.");

    if (data.category_id) {
      const category = await categoryRepository.findById(data.category_id);
      if (!category) {
        throw new Error("La categoria especificada no existe.");
      }
    }

    return productRepository.update(id, data);
  }

  async delete(id: string): Promise<void> {
    const product = await productRepository.findById(id);
    if (!product) throw new Error("Producto no encontrado.");
    await productRepository.delete(id);
  }
}

export = new ProductService();
