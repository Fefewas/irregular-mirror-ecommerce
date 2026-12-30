import type { RequestHandler } from "express";
import { invalidRequest } from "../../../domain/errors";
import { sendError } from "../errorResponse";
import type { OrderService } from "../../../application/orderService";
import type {
  CreateOrderInput,
  UpdateOrderDetailsInput,
  UpdateOrderStatusInput,
} from "../../../domain/order";

export function createOrderController(orderService: OrderService) {
  const getAll: RequestHandler = async (_req, res, next) => {
    try {
      const orders = await orderService.getAll();
      res.status(200).json({ success: true, data: orders });
    } catch (error) {
      next(error);
    }
  };

  const getById: RequestHandler<Record<string, string>> = async (
    req,
    res,
    next,
  ) => {
    const id = req.params.id;
    if (typeof id !== "string") {
      sendError(res, invalidRequest("INVALID_ID", "Id de pedido invalido."));
      return;
    }

    try {
      const order = await orderService.getById(id);
      res.status(200).json({ success: true, data: order });
    } catch (error) {
      next(error);
    }
  };

  const create: RequestHandler<
    Record<string, string>,
    unknown,
    CreateOrderInput
  > = async (req, res, next) => {
    try {
      const order = await orderService.create(req.body);
      res.status(201).json({
        success: true,
        message: "Pedido creado correctamente.",
        data: order,
      });
    } catch (error) {
      next(error);
    }
  };

  const updateStatus: RequestHandler<
    Record<string, string>,
    unknown,
    UpdateOrderStatusInput
  > = async (req, res, next) => {
    const id = req.params.id;
    if (typeof id !== "string") {
      sendError(res, invalidRequest("INVALID_ID", "Id de pedido invalido."));
      return;
    }

    try {
      const { status, ...shipment } = req.body;
      const order = await orderService.updateStatus(id, status, shipment);
      res.status(200).json({
        success: true,
        message: "Estado actualizado correctamente.",
        data: order,
      });
    } catch (error) {
      next(error);
    }
  };

  const updateDetails: RequestHandler<
    Record<string, string>,
    unknown,
    UpdateOrderDetailsInput
  > = async (req, res, next) => {
    const id = req.params.id;
    if (typeof id !== "string") {
      sendError(res, invalidRequest("INVALID_ID", "Id de pedido invalido."));
      return;
    }

    try {
      const order = await orderService.updateDetails(id, req.body);
      res.status(200).json({
        success: true,
        message: "Pedido actualizado correctamente.",
        data: order,
      });
    } catch (error) {
      next(error);
    }
  };

  return { getAll, getById, create, updateStatus, updateDetails };
}
