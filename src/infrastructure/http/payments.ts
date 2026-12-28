import type { PaymentGateway } from "../../application/ports";
import type { PaymentResult } from "../../domain/payment";
import type { ApiResponse } from "./apiResponse";
import { apiFetch } from "./client";

export const paymentGateway: PaymentGateway = {
  getResult(transactionId) {
    return apiFetch<ApiResponse<PaymentResult>>(
      `/payments/transactions/${encodeURIComponent(transactionId)}`,
    ).then((response) => response.data);
  },
};
