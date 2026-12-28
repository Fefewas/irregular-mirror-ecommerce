import { createHash, timingSafeEqual } from "node:crypto";
import axios, { type AxiosResponse } from "axios";
import Joi, { type ObjectSchema } from "joi";
import { safeCause } from "../../application/errorSummary";
import type { PaymentGateway } from "../../application/ports/services";
import { DomainError } from "../../domain/errors";
import type {
  PaymentTransaction,
  PaymentWebhookPayload,
} from "../../domain/payment";

type GatewayConfig = {
  baseUrl: string | undefined;
  privateKey: string | undefined;
  eventsKey: string | undefined;
};

type TransactionResponse = { data: PaymentTransaction };

const transactionSchema: ObjectSchema<PaymentTransaction> =
  Joi.object<PaymentTransaction>({
    id: Joi.string().min(1).max(200).required(),
    reference: Joi.string().min(1).max(200).required(),
    status: Joi.string().min(1).max(50).required(),
    amount_in_cents: Joi.number().integer().min(0).required(),
    currency: Joi.string().length(3).required(),
  }).unknown(true);

const transactionResponseSchema: ObjectSchema<TransactionResponse> =
  Joi.object<TransactionResponse>({
    data: transactionSchema.required(),
  }).unknown(true);

function invalidConfiguration(): DomainError {
  return new DomainError(
    503,
    "WOMPI_CONFIGURATION_INVALID",
    "La configuración del servicio de pagos no es válida.",
  );
}

function resolveSignedValue(data: unknown, property: string): string | null {
  let value: unknown = data;
  for (const key of property.split(".")) {
    if (
      key === "__proto__" ||
      key === "constructor" ||
      key === "prototype" ||
      typeof value !== "object" ||
      value === null ||
      !Object.prototype.hasOwnProperty.call(value, key)
    ) {
      return null;
    }
    value = (value as Record<string, unknown>)[key];
  }

  if (
    typeof value !== "string" &&
    typeof value !== "number" &&
    typeof value !== "boolean"
  ) {
    return null;
  }
  return String(value);
}

export class WompiGateway implements PaymentGateway {
  constructor(private readonly config: GatewayConfig) {}

  verifySignature(payload: PaymentWebhookPayload): boolean {
    const { eventsKey } = this.configuration();
    const values = payload.signature.properties.map((property) =>
      resolveSignedValue(payload.data, property),
    );
    if (values.some((value) => value === null)) return false;

    const expected = createHash("sha256")
      .update(`${values.join("")}${payload.timestamp}${eventsKey}`)
      .digest();
    const received = Buffer.from(payload.signature.checksum, "hex");
    return (
      received.length === expected.length && timingSafeEqual(expected, received)
    );
  }

  async getTransaction(transactionId: string): Promise<PaymentTransaction> {
    const { baseUrl, privateKey } = this.configuration();
    let response: AxiosResponse<TransactionResponse>;
    try {
      response = await axios.get<TransactionResponse>(
        `${baseUrl}/transactions/${encodeURIComponent(transactionId)}`,
        {
          headers: { Authorization: `Bearer ${privateKey}` },
          timeout: 10_000,
        },
      );
    } catch (error) {
      throw new DomainError(
        502,
        "WOMPI_LOOKUP_FAILED",
        "No fue posible consultar la transacción en Wompi.",
        safeCause("Wompi transaction lookup", error),
      );
    }

    const { error, value } = transactionResponseSchema.validate(response.data, {
      abortEarly: false,
    });
    if (error) {
      throw new DomainError(
        502,
        "WOMPI_RESPONSE_INVALID",
        "Wompi devolvió una respuesta de transacción inválida.",
        new Error("Wompi transaction response validation failed."),
      );
    }
    return value.data;
  }

  private configuration() {
    const { baseUrl, privateKey, eventsKey } = this.config;
    if (!baseUrl?.trim() || !privateKey?.trim() || !eventsKey?.trim()) {
      throw new DomainError(
        503,
        "WOMPI_CONFIGURATION_MISSING",
        "El servicio de pagos no está configurado.",
      );
    }
    let parsedBaseUrl: URL;
    try {
      parsedBaseUrl = new URL(baseUrl);
    } catch {
      throw invalidConfiguration();
    }
    if (parsedBaseUrl.protocol !== "https:") throw invalidConfiguration();

    return { baseUrl: baseUrl.replace(/\/+$/, ""), privateKey, eventsKey };
  }
}
