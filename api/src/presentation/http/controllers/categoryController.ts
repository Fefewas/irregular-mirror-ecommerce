import type { RequestHandler } from "express";
import { invalidRequest } from "../../../domain/errors";
import { sendError } from "../errorResponse";
import type { CategoryService } from "../../../application/categoryService";

export function createCategoryController(categoryService: CategoryService) {
  const getAll: RequestHandler = async (_req, res, next) => {
    try {
      const categories = await categoryService.getAll();
      res.status(200).json({ success: true, data: categories });
    } catch (error) {
      next(error);
    }
  };

  const create: RequestHandler = async (req, res, next) => {
    try {
      const category = await categoryService.create(req.body);
      res.status(201).json({
        success: true,
        message: "Categoria creada correctamente.",
        data: category,
      });
    } catch (error) {
      next(error);
    }
  };

  const update: RequestHandler = async (req, res, next) => {
    const id = req.params.id;
    if (typeof id !== "string") {
      sendError(res, invalidRequest("INVALID_ID", "Id de categoria invalido."));
      return;
    }

    try {
      const category = await categoryService.update(id, req.body);
      res.status(200).json({
        success: true,
        message: "Categoria actualizada correctamente.",
        data: category,
      });
    } catch (error) {
      next(error);
    }
  };

  const remove: RequestHandler = async (req, res, next) => {
    const id = req.params.id;
    if (typeof id !== "string") {
      sendError(res, invalidRequest("INVALID_ID", "Id de categoria invalido."));
      return;
    }

    try {
      await categoryService.delete(id);
      res
        .status(204)
        .json({ success: true, message: "Categoria eliminada correctamente." });
    } catch (error) {
      next(error);
    }
  };

  return { getAll, create, update, delete: remove };
}
