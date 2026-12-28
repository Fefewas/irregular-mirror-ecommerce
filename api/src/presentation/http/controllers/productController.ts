import type { RequestHandler } from "express";
import { validationErrorResponse } from "../middlewares/validationResponse";
import type { ProductService } from "../../../application/productService";
import productFiltersSchema = require("../validators/productFiltersValidator");

export function createProductController(productService: ProductService) {
  const getAll: RequestHandler = async (req, res, next) => {
    const { error, value } = productFiltersSchema.validate(req.query, {
      abortEarly: false,
      convert: true,
      stripUnknown: true,
    });
    if (error) {
      res.status(400).json(validationErrorResponse(error));
      return;
    }

    try {
      const products = await productService.getAll(value);
      res.status(200).json({ success: true, data: products });
    } catch (requestError) {
      next(requestError);
    }
  };

  const getBySlug: RequestHandler = async (req, res, next) => {
    const slug = req.params.slug;
    if (typeof slug !== "string") {
      res.status(400).json({ success: false, message: "Slug de producto invalido." });
      return;
    }

    try {
      const product = await productService.getBySlug(slug);
      res.status(200).json({ success: true, data: product });
    } catch (error) {
      next(error);
    }
  };

  const create: RequestHandler = async (req, res, next) => {
    try {
      const product = await productService.create(req.body);
      res.status(201).json({
        success: true,
        message: "Producto creado correctamente.",
        data: product,
      });
    } catch (error) {
      next(error);
    }
  };

  const update: RequestHandler = async (req, res, next) => {
    const id = req.params.id;
    if (typeof id !== "string") {
      res.status(400).json({ success: false, message: "Id de producto invalido." });
      return;
    }

    try {
      const product = await productService.update(id, req.body);
      res.status(200).json({
        success: true,
        message: "Producto actualizado correctamente.",
        data: product,
      });
    } catch (error) {
      next(error);
    }
  };

  const remove: RequestHandler = async (req, res, next) => {
    const id = req.params.id;
    if (typeof id !== "string") {
      res.status(400).json({ success: false, message: "Id de producto invalido." });
      return;
    }

    try {
      await productService.delete(id);
      res
        .status(200)
        .json({ success: true, message: "Producto eliminado correctamente." });
    } catch (error) {
      next(error);
    }
  };

  return { getAll, getBySlug, create, update, delete: remove };
}
