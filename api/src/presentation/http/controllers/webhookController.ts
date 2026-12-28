import type { RequestHandler } from "express";
import type { WompiWebhookPayload } from "../types/wompi";
import wompiService = require("../services/wompiService");

const wompi: RequestHandler<
  Record<string, string>,
  unknown,
  WompiWebhookPayload
> = async (req, res, next) => {
  try {
    await wompiService.processWebhook(req.body);
    res.sendStatus(200);
  } catch (error) {
    next(error);
  }
};

export = { wompi };
