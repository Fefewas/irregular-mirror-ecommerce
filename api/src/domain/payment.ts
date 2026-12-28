export type PaymentWebhookPayload = {
  event: string;
  data: Record<string, unknown>;
  signature: {
    properties: string[];
    checksum: string;
  };
  timestamp: number;
};

export type PaymentTransaction = {
  id: string;
  reference: string;
  status: string;
  amount_in_cents: number;
  currency: string;
};

const supportedStatuses = [
  "APPROVED",
  "DECLINED",
  "ERROR",
  "EXPIRED",
  "PENDING",
  "VOIDED",
];

export function isSupportedTransactionStatus(status: string): boolean {
  return supportedStatuses.includes(status);
}
