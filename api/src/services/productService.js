const productRepository = require("../repositories/productRepository");
const categoryRepository = require("../repositories/categoryRepository");

class Productservice {
  async getAll(filters) {
    return await productRepository.findWithFilters(filters);
  }

  async getBySlug(slug) {
    const product = await productRepository.findBySlug(slug);
    if (!product) throw new Error("Producto no encontrado.");
    return product;
  }

  async create(data) {
    const exists = await productRepository.findBySlug(data.slug);
    if (exists) throw new Error("Ya existe un producto con ese slug.");
    if (data.category_id) {
      const category = await categoryRepository.findById(data.category_id);
      if (!category) throw new Error("La categoria especificada no existe.");
    }
    return await productRepository.create(data);
  }

  async update(id, data) {
    const product = await productRepository.findById(id);
    if (!product) throw new Error("Producto no encontrado.");
    if (data.category_id) {
      const category = await categoryRepository.findById(data.category_id);
      if (!category) throw new Error("La categoria especificada no existe.");
    }
    return await productRepository.update(id, data);
  }

  async delete(id) {
    const product = await productRepository.findById(id);
    if (!product) throw new Error("Producto no encontrado.");
    await productRepository.delete(id);
  }
}

module.exports = new Productservice();
