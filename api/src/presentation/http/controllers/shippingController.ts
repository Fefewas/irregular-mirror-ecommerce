import type { RequestHandler } from "express";
import type { ShippingService } from "../../../application/shippingService";
import type {
  ShippingQuoteInput,
  ShippingSettings,
  ShippingZoneName,
  UpdateShippingRateInput,
  UpdateShippingZoneInput,
} from "../../../domain/shipping";

export function createShippingController(shippingService: ShippingService) {
  const getAll: RequestHandler = async (_req, res, next) => {
    try {
      const rates = await shippingService.getAll();
      res.status(200).json({ success: true, data: rates });
    } catch (error) {
      next(error);
    }
  };

  const updateDepartment: RequestHandler<
    { department: string },
    unknown,
    UpdateShippingRateInput
  > = async (req, res, next) => {
    try {
      const rate = await shippingService.updateDepartmentZone(
        req.params.department,
        req.body.zone,
      );
      res.status(200).json({
        success: true,
        message: "Destino actualizado correctamente.",
        data: rate,
      });
    } catch (error) {
      next(error);
    }
  };

  const quote: RequestHandler<unknown, unknown, ShippingQuoteInput> = async (
    req,
    res,
    next,
  ) => {
    try {
      const cost = await shippingService.quote(req.body);
      res.status(200).json({ success: true, data: { cost } });
    } catch (error) {
      next(error);
    }
  };

  const getSettings: RequestHandler = async (_req, res, next) => {
    try {
      const data = await shippingService.getSettings();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

  const updateSettings: RequestHandler<
    unknown,
    unknown,
    ShippingSettings
  > = async (req, res, next) => {
    try {
      const settings = await shippingService.updateSettings(req.body);
      res.status(200).json({
        success: true,
        message: "Ajustes de envío actualizados correctamente.",
        data: settings,
      });
    } catch (error) {
      next(error);
    }
  };

  const updateZone: RequestHandler<
    { zone: ShippingZoneName },
    unknown,
    UpdateShippingZoneInput
  > = async (req, res, next) => {
    try {
      const zone = await shippingService.updateZone(req.params.zone, req.body);
      res.status(200).json({
        success: true,
        message: "Tarifa actualizada correctamente.",
        data: zone,
      });
    } catch (error) {
      next(error);
    }
  };

  return {
    getAll,
    updateDepartment,
    quote,
    getSettings,
    updateSettings,
    updateZone,
  };
}
