import Joi, { type ObjectSchema } from "joi";
import type { PaymentWebhookPayload } from "../../../domain/payment";

const signatureSchema: ObjectSchema<PaymentWebhookPayload["signature"]> =
  Joi.object<PaymentWebhookPayload["signature"]>({
    properties: Joi.array()
      .items(
        Joi.string()
          .pattern(/^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)*$/)
          .max(128),
      )
      .min(1)
      .max(32)
      .required(),
    checksum: Joi.string().hex().length(64).required(),
  });

const wompiWebhookSchema: ObjectSchema<PaymentWebhookPayload> =
  Joi.object<PaymentWebhookPayload>({
    event: Joi.string().min(1).max(100).required(),
    data: Joi.object().unknown(true).required(),
    signature: signatureSchema.required(),
    timestamp: Joi.number().integer().min(0).required(),
  }).unknown(true);

export = wompiWebhookSchema;
