const categoryRepository = require("../repositories/categoryRepository");

class CategoryService {
  async getAll() {
    return await categoryRepository.findAll();
  }

  async create(data) {
    const exists = await categoryRepository.findBySlug(data.slug);
    if (exists) throw new Error("Ya existe una categoria con ese slug.");
    return await categoryRepository.create(data);
  }

  async update(id, data) {
    const category = await categoryRepository.findById(id);
    if (!category) throw new Error("Categoria no encontrada.");
    return await categoryRepository.update(id, data);
  }

  async delete(id) {
    const product = await categoryRepository.findById(id);
    if (!product) throw new Error("Producto no encontrado.");
    await productRepository.delete(id);
  }
}

module.exports = new CategoryService();
