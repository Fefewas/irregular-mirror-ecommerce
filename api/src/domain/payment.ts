export type WompiWebhookPayload = {
  event: string;
  data: Record<string, unknown>;
  signature: {
    properties: string[];
    checksum: string;
  };
  timestamp: number;
};

export type WompiTransaction = {
  id: string;
  reference: string;
  status: string;
  amount_in_cents: number;
  currency: string;
};

export type WompiTransactionResponse = {
  data: WompiTransaction;
};
