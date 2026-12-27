import { createHash, timingSafeEqual } from "node:crypto";
import axios, { type AxiosResponse } from "axios";
import Joi, { type ObjectSchema } from "joi";
import env = require("../config/env");
import orderRepository = require("../repositories/orderRepository");
import paymentEmailOutboxService = require("./paymentEmailOutboxService");
import type {
  WompiTransaction,
  WompiTransactionResponse,
  WompiWebhookPayload,
} from "../types/wompi";

class WompiServiceError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(
    status: number,
    code: string,
    message: string,
    cause?: unknown,
  ) {
    super(message, { cause });
    this.status = status;
    this.code = code;
  }
}

function safeCause(operation: string, error: unknown): Error {
  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string" &&
    /^[A-Z0-9_]+$/.test(error.code)
      ? ` (${error.code})`
      : "";
  return new Error(`${operation} failed${code}`);
}

const transactionSchema: ObjectSchema<WompiTransaction> =
  Joi.object<WompiTransaction>({
    id: Joi.string().min(1).max(200).required(),
    reference: Joi.string().min(1).max(200).required(),
    status: Joi.string().min(1).max(50).required(),
    amount_in_cents: Joi.number().integer().min(0).required(),
    currency: Joi.string().length(3).required(),
  }).unknown(true);

const transactionResponseSchema: ObjectSchema<WompiTransactionResponse> =
  Joi.object<WompiTransactionResponse>({
    data: transactionSchema.required(),
  }).unknown(true);

function wompiConfiguration(): {
  baseUrl: string;
  privateKey: string;
  eventsKey: string;
} {
  const { baseUrl, privateKey, eventsKey } = env.wompi;
  if (!baseUrl?.trim() || !privateKey?.trim() || !eventsKey?.trim()) {
    throw new WompiServiceError(
      503,
      "WOMPI_CONFIGURATION_MISSING",
      "El servicio de pagos no está configurado.",
    );
  }
  let parsedBaseUrl: URL;
  try {
    parsedBaseUrl = new URL(baseUrl);
  } catch {
    throw new WompiServiceError(
      503,
      "WOMPI_CONFIGURATION_INVALID",
      "La configuración del servicio de pagos no es válida.",
    );
  }
  if (parsedBaseUrl.protocol !== "https:") {
    throw new WompiServiceError(
      503,
      "WOMPI_CONFIGURATION_INVALID",
      "La configuración del servicio de pagos no es válida.",
    );
  }

  return {
    baseUrl: baseUrl.replace(/\/+$/, ""),
    privateKey,
    eventsKey,
  };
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

class WompiService {
  private verifySignature(payload: WompiWebhookPayload): boolean {
    const { eventsKey } = wompiConfiguration();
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

  private async getTransaction(
    transactionId: string,
  ): Promise<WompiTransaction> {
    const { baseUrl, privateKey } = wompiConfiguration();
    let response: AxiosResponse<WompiTransactionResponse>;
    try {
      response = await axios.get<WompiTransactionResponse>(
        `${baseUrl}/transactions/${encodeURIComponent(transactionId)}`,
        {
          headers: { Authorization: `Bearer ${privateKey}` },
          timeout: 10_000,
        },
      );
    } catch (error) {
      throw new WompiServiceError(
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
      throw new WompiServiceError(
        502,
        "WOMPI_RESPONSE_INVALID",
        "Wompi devolvió una respuesta de transacción inválida.",
        new Error("Wompi transaction response validation failed."),
      );
    }
    return value.data;
  }

  async processWebhook(payload: WompiWebhookPayload): Promise<void> {
    if (!this.verifySignature(payload)) {
      throw new WompiServiceError(
        401,
        "WOMPI_SIGNATURE_INVALID",
        "Firma del evento de pago inválida.",
      );
    }

    if (payload.event !== "transaction.updated") return;

    const eventTransaction = payload.data.transaction;
    if (
      typeof eventTransaction !== "object" ||
      eventTransaction === null ||
      !("id" in eventTransaction) ||
      typeof eventTransaction.id !== "string" ||
      !eventTransaction.id
    ) {
      throw new WompiServiceError(
        400,
        "WOMPI_EVENT_INVALID",
        "El evento de pago no contiene una transacción válida.",
      );
    }

    const transaction = await this.getTransaction(eventTransaction.id);
    if (transaction.id !== eventTransaction.id) {
      throw new WompiServiceError(
        502,
        "WOMPI_TRANSACTION_MISMATCH",
        "La transacción consultada no coincide con el evento.",
      );
    }

    let order;
    try {
      order = await orderRepository.findByOrderNumber(transaction.reference);
    } catch (error) {
      throw new WompiServiceError(
        500,
        "ORDER_LOOKUP_FAILED",
        "No fue posible validar el pedido asociado al pago.",
        safeCause("Order lookup", error),
      );
    }
    if (!order) {
      throw new WompiServiceError(
        404,
        "ORDER_NOT_FOUND",
        "No se encontró el pedido asociado al pago.",
      );
    }

    if (
      transaction.currency.toUpperCase() !== "COP" ||
      transaction.amount_in_cents !== Math.round(order.total * 100)
    ) {
      throw new WompiServiceError(
        409,
        "WOMPI_AMOUNT_MISMATCH",
        "El valor de la transacción no coincide con el pedido.",
      );
    }

    const transactionStatus = transaction.status.toUpperCase();
    const supportedStatuses = [
      "APPROVED",
      "DECLINED",
      "ERROR",
      "EXPIRED",
      "PENDING",
      "VOIDED",
    ];
    if (!supportedStatuses.includes(transactionStatus)) {
      console.warn("Wompi devolvió un estado de transacción no soportado.", {
        status: transactionStatus,
      });
      return;
    }

    if (order.payment_status === "approved") {
      await this.processPendingEmails();
      return;
    }

    try {
      await orderRepository.applyWompiPayment(
        order.id,
        transaction.id,
        transactionStatus.toLowerCase(),
      );
    } catch (error) {
      throw new WompiServiceError(
        500,
        "ORDER_PAYMENT_UPDATE_FAILED",
        "No fue posible actualizar el estado del pedido.",
        safeCause("Order payment update", error),
      );
    }
    await this.processPendingEmails();
  }

  private async processPendingEmails(): Promise<void> {
    try {
      await paymentEmailOutboxService.processPending();
    } catch (error) {
      throw new WompiServiceError(
        500,
        "PAYMENT_NOTIFICATION_QUEUE_FAILED",
        "No fue posible procesar la notificación del pago.",
        safeCause("Payment notification queue", error),
      );
    }
  }
}

export = new WompiService();
