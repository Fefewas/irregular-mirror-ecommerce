import type { RequestHandler } from "express";
import type { ShippingService } from "../../../application/shippingService";
import type { UpdateShippingRateInput } from "../../../domain/shipping";

export function createShippingController(shippingService: ShippingService) {
  const getAll: RequestHandler = async (_req, res, next) => {
    try {
      const rates = await shippingService.getAll();
      res.status(200).json({ success: true, data: rates });
    } catch (error) {
      next(error);
    }
  };

  const update: RequestHandler<
    { department: string },
    unknown,
    UpdateShippingRateInput
  > = async (req, res, next) => {
    try {
      const rate = await shippingService.updateCost(
        req.params.department,
        req.body.cost,
      );
      res.status(200).json({
        success: true,
        message: "Tarifa actualizada correctamente.",
        data: rate,
      });
    } catch (error) {
      next(error);
    }
  };

  return { getAll, update };
}
