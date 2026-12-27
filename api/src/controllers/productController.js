const productService = require("../services/productService");


  exports.getAll = async (req, res, next) => {
    try {
      const products = await productService.getAll(req.query);
      return res.status(200).json({ success: true, data: products });
    } catch (err) {
      next(err);
    }
  }

  exports.getBySlug = async (req, res, next) => {
    try {
      const product = await productService.getBySlug(req.params.slug);
      return res.status(200).json({ success: true, data: product });
    } catch (err) {
      next(err);
    }
  }

  exports.create = async(req, res, next) => {
    try {
      const product = await productService.create(req.body);
      return res.status(201).json({
        success: true,
        message: "Producto creado correctamente.",
        data: product,
      });
    } catch (err) {
      next(err);
    }
  }

  exports.update= async(req, res, next) => {
    try {
      const product = await productService.update(req.params.id, req.body);
      return res.status(200).json({
        success: true,
        message: "Producto actualizado correctamente.",
        data: product,
      });
    } catch (err) {
      next(err);
    }
  }

  exports.delete= async (req, res, next) => {
    try {
      await productService.delete(req.params.id);
      return res
        .status(200)
        .json({ success: true, message: "Producto eliminado correctamente." });
    } catch (err) {
      next(err);
    }
  }

