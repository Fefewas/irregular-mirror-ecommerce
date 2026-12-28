import type { RequestHandler } from "express";
import { invalidRequest } from "../../../domain/errors";
import { joiError, sendError } from "../errorResponse";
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
      sendError(res, joiError(error));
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
      sendError(res, invalidRequest("INVALID_SLUG", "Slug de producto invalido."));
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
      sendError(res, invalidRequest("INVALID_ID", "Id de producto invalido."));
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
      sendError(res, invalidRequest("INVALID_ID", "Id de producto invalido."));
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
