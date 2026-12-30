import type { AuthenticatedUser, LoginResult } from "../../domain/auth";
import type { OrderRow } from "../../domain/order";
import type { PaymentTransaction, PaymentWebhookPayload } from "../../domain/payment";

export interface TokenService {
  issue(user: AuthenticatedUser): LoginResult;
  /** Devuelve null si el token no es válido. */
  verify(token: string): AuthenticatedUser | null;
}

export interface ImageStorage {
  /** Guarda el archivo y devuelve su URL pública. */
  upload(path: string, content: Buffer, contentType: string): Promise<string>;
}

export type CheckoutSession = {
  publicKey: string;
  sign(reference: string, amountInCents: number): string;
};

export interface CheckoutProvider {
  /** Devuelve null si faltan las llaves de pago. */
  openSession(): CheckoutSession | null;
}

export interface PaymentGateway {
  verifySignature(payload: PaymentWebhookPayload): boolean;
  getTransaction(transactionId: string): Promise<PaymentTransaction>;
}

export interface PaymentNotifier {
  sendPaymentApproved(order: OrderRow): Promise<void>;
  sendOrderShipped(order: OrderRow): Promise<void>;
  /** Avisa al administrador. Sin destinatario configurado no hace nada. */
  sendSaleAlert(order: OrderRow): Promise<void>;
}
