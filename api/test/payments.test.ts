import assert = require("node:assert/strict");
import { createHash } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";

process.env.SUPABASE_URL = "https://example.invalid";
process.env.SUPABASE_SECRET_KEY = "test-only-key";
process.env.JWT_SECRET = "test-only-secret";
process.env.JWT_EXPIRES_IN = "1h";
process.env.ADMIN_USERNAME = "test-admin";
process.env.ADMIN_PASSWORD = "test-password";
process.env.ADMIN_NOTIFICATION_EMAIL = "ventas@example.com";
process.env.WOMPI_BASE_URL = "https://sandbox.example.invalid/v1";
process.env.WOMPI_PUBLIC_KEY = "test-only-public-key";
process.env.WOMPI_PRIVATE_KEY = "test-only-private-key";
process.env.WOMPI_EVENTS_KEY = "test-only-events-key";
process.env.WOMPI_INTEGRITY_KEY = "test-only-integrity-key";
const wompiEventsKey = "test-only-events-key";

const axios = require("axios");
const app: typeof import("../src/app") = require("../dist/app");
const orderRepository: typeof import("../src/main/container").orderRepository =
  require("../dist/main/container").orderRepository;
const emailService: typeof import("../src/main/container").emailService =
  require("../dist/main/container").emailService;
const paymentEmailOutboxRepository: typeof import("../src/main/container").paymentEmailOutboxRepository =
  require("../dist/main/container").paymentEmailOutboxRepository;
const paymentEmailOutboxService: typeof import("../src/main/container").paymentEmailOutboxService =
  require("../dist/main/container").paymentEmailOutboxService;

const order: import("../src/domain/order").OrderRow = {
  id: "order-1",
  order_number: "IM-20261227-ABC123",
  status: "pendiente",
  payment_status: "pending",
  payment_reference: null,
  customer_name: "Ana",
  customer_email: "ana@example.com",
  customer_phone: "+573005550101",
  shipping_address: "Calle 10 # 20-30",
  shipping_city: "Bogotá",
  shipping_department: "Bogotá D.C.",
  shipping_notes: null,
  items: [],
  subtotal: 125000,
  shipping_cost: 0,
  total: 125000,
  created_at: "2026-12-27T00:00:00.000Z",
};

async function withServer(callback: (baseUrl: string) => Promise<void>) {
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address();

  assert.ok(address && typeof address !== "string");

  try {
    await callback(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

function signedWebhook(
  transaction: Record<string, unknown>,
  event = "transaction.updated",
) {
  const timestamp = 1_861_500_000;
  const properties = [
    "transaction.id",
    "transaction.status",
    "transaction.amount_in_cents",
  ];
  const data = { transaction };
  const signedValues = properties
    .map((property) =>
      property
        .split(".")
        .reduce<unknown>((value, key) => {
          if (typeof value !== "object" || value === null || !(key in value)) {
            return undefined;
          }
          return (value as Record<string, unknown>)[key];
        }, data),
    )
    .join("");
  const checksum = createHash("sha256")
    .update(`${signedValues}${timestamp}${wompiEventsKey}`)
    .digest("hex")
    .toUpperCase();

  return {
    event,
    data,
    signature: { properties, checksum },
    timestamp,
    environment: "test",
  };
}

async function postWebhook(baseUrl: string, body: object) {
  return fetch(`${baseUrl}/api/wehooks/wompi`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("valid webhook verifies Wompi's signed timestamp and applies official payment", async () => {
  const originalGet = axios.get;
  const originalFind = orderRepository.findByOrderNumber;
  const originalApply = orderRepository.applyWompiPayment;
  const originalProcessPending = paymentEmailOutboxService.processPending;
  let receivedPayment: {
    orderId: string;
    transactionId: string;
    paymentStatus: string;
  } | undefined;
  let request:
    | {
        url: string;
        options?: {
          timeout?: number;
          headers?: Record<string, string>;
        };
      }
    | undefined;
  axios.get = async (
    url: string,
    options?: { timeout?: number; headers?: Record<string, string> },
  ) => {
    request = { url, options };
    return {
      data: {
        data: {
          id: "tx-1",
          reference: order.order_number,
          status: "APPROVED",
          amount_in_cents: 12500000,
          currency: "COP",
        },
      },
    };
  };
  orderRepository.findByOrderNumber = async () => order;
  orderRepository.applyWompiPayment = async (
    orderId,
    transactionId,
    paymentStatus,
  ) => {
    receivedPayment = { orderId, transactionId, paymentStatus };
    return true;
  };
  paymentEmailOutboxService.processPending = async () => {};

  try {
    await withServer(async (baseUrl) => {
      const response = await postWebhook(
        baseUrl,
        signedWebhook({
          id: "tx-1",
          status: "PENDING",
          amount_in_cents: 12500000,
        }),
      );

      assert.equal(response.status, 200);
      assert.deepEqual(receivedPayment, {
        orderId: "order-1",
        transactionId: "tx-1",
        paymentStatus: "approved",
      });
      assert.equal(
        request?.url,
        "https://sandbox.example.invalid/v1/transactions/tx-1",
      );
      assert.equal(request?.options?.timeout, 10000);
      assert.equal(
        request?.options?.headers?.Authorization,
        "Bearer test-only-private-key",
      );
    });
  } finally {
    axios.get = originalGet;
    orderRepository.findByOrderNumber = originalFind;
    orderRepository.applyWompiPayment = originalApply;
    paymentEmailOutboxService.processPending = originalProcessPending;
  }
});

test("replayed approved transactions do not update orders again", async () => {
  const originalGet = axios.get;
  const originalFind = orderRepository.findByOrderNumber;
  const originalApply = orderRepository.applyWompiPayment;
  const originalProcessPending = paymentEmailOutboxService.processPending;
  let updateCalls = 0;
  let outboxCalls = 0;
  axios.get = async () => ({
    data: {
      data: {
        id: "tx-1",
        reference: order.order_number,
        status: "APPROVED",
        amount_in_cents: 12500000,
        currency: "COP",
      },
    },
  });
  orderRepository.findByOrderNumber = async () => ({
    ...order,
    status: "pagado",
    payment_status: "approved",
    payment_reference: "tx-1",
  });
  orderRepository.applyWompiPayment = async () => {
    updateCalls += 1;
    return false;
  };
  paymentEmailOutboxService.processPending = async () => {
    outboxCalls += 1;
  };

  try {
    await withServer(async (baseUrl) => {
      const response = await postWebhook(
        baseUrl,
        signedWebhook({
          id: "tx-1",
          status: "APPROVED",
          amount_in_cents: 12500000,
        }),
      );
      assert.equal(response.status, 200);
      assert.equal(updateCalls, 0);
      assert.equal(outboxCalls, 1);
    });
  } finally {
    axios.get = originalGet;
    orderRepository.findByOrderNumber = originalFind;
    orderRepository.applyWompiPayment = originalApply;
    paymentEmailOutboxService.processPending = originalProcessPending;
  }
});

test("webhook maps pending and failed statuses from the official transaction", async () => {
  const originalGet = axios.get;
  const originalFind = orderRepository.findByOrderNumber;
  const originalApply = orderRepository.applyWompiPayment;
  const originalProcessPending = paymentEmailOutboxService.processPending;
  let officialStatus: string | undefined;
  let receivedPayment: string | undefined;
  axios.get = async () => ({
    data: {
      data: {
        id: "tx-1",
        reference: order.order_number,
        status: officialStatus,
        amount_in_cents: 12500000,
        currency: "COP",
      },
    },
  });
  orderRepository.findByOrderNumber = async () => order;
  orderRepository.applyWompiPayment = async (
    _orderId,
    _transactionId,
    paymentStatus,
  ) => {
    receivedPayment = paymentStatus;
    return true;
  };
  paymentEmailOutboxService.processPending = async () => {};

  try {
    await withServer(async (baseUrl) => {
      const statuses = [
        { official: "PENDING", payment: "pending" },
        { official: "DECLINED", payment: "declined" },
        { official: "VOIDED", payment: "voided" },
      ];
      for (const status of statuses) {
        officialStatus = status.official;
        const response = await postWebhook(
          baseUrl,
          signedWebhook({
            id: "tx-1",
            status: "PENDING",
            amount_in_cents: 12500000,
          }),
        );
        assert.equal(response.status, 200);
        assert.equal(receivedPayment, status.payment);
      }
    });
  } finally {
    axios.get = originalGet;
    orderRepository.findByOrderNumber = originalFind;
    orderRepository.applyWompiPayment = originalApply;
    paymentEmailOutboxService.processPending = originalProcessPending;
  }
});

test("invalid webhook signatures are rejected before provider or database access", async () => {
  const originalGet = axios.get;
  const originalFind = orderRepository.findByOrderNumber;
  let providerCalls = 0;
  let repositoryCalls = 0;
  axios.get = async () => {
    providerCalls += 1;
    throw new Error("No se esperaba consultar Wompi");
  };
  orderRepository.findByOrderNumber = async () => {
    repositoryCalls += 1;
    return order;
  };

  try {
    await withServer(async (baseUrl) => {
      const body = signedWebhook({
        id: "tx-1",
        status: "APPROVED",
        amount_in_cents: 12500000,
      });
      body.signature.checksum = "0".repeat(64);
      const response = await postWebhook(baseUrl, body);

      assert.equal(response.status, 401);
      assert.equal(providerCalls, 0);
      assert.equal(repositoryCalls, 0);
    });
  } finally {
    axios.get = originalGet;
    orderRepository.findByOrderNumber = originalFind;
  }
});

test("malformed webhook bodies are rejected by validation", async () => {
  await withServer(async (baseUrl) => {
    const response = await postWebhook(baseUrl, { event: "transaction.updated" });
    assert.equal(response.status, 400);
  });
});

test("webhook rejects provider transactions with a mismatched amount", async () => {
  const originalGet = axios.get;
  const originalFind = orderRepository.findByOrderNumber;
  const originalApply = orderRepository.applyWompiPayment;
  let updateCalls = 0;
  axios.get = async () => ({
    data: {
      data: {
        id: "tx-1",
        reference: order.order_number,
        status: "APPROVED",
        amount_in_cents: 1,
        currency: "COP",
      },
    },
  });
  orderRepository.findByOrderNumber = async () => order;
  orderRepository.applyWompiPayment = async () => {
    updateCalls += 1;
    return false;
  };

  try {
    await withServer(async (baseUrl) => {
      const response = await postWebhook(
        baseUrl,
        signedWebhook({
          id: "tx-1",
          status: "APPROVED",
          amount_in_cents: 12500000,
        }),
      );
      assert.equal(response.status, 409);
      assert.equal(updateCalls, 0);
    });
  } finally {
    axios.get = originalGet;
    orderRepository.findByOrderNumber = originalFind;
    orderRepository.applyWompiPayment = originalApply;
  }
});

test("provider failures return a generic error without leaking provider details", async () => {
  const originalGet = axios.get;
  axios.get = async () => {
    throw new Error("private provider response details");
  };

  try {
    await withServer(async (baseUrl) => {
      const response = await postWebhook(
        baseUrl,
        signedWebhook({
          id: "tx-1",
          status: "APPROVED",
          amount_in_cents: 12500000,
        }),
      );
      const body = await response.json();

      assert.equal(response.status, 502);
      assert.equal(body.error.code, "WOMPI_LOOKUP_FAILED");
      assert.equal(
        JSON.stringify(body).includes("private provider response details"),
        false,
      );
    });
  } finally {
    axios.get = originalGet;
  }
});

test("payment outbox sends and marks claimed notifications as sent", async () => {
  const originalClaim = paymentEmailOutboxRepository.claimPending;
  const originalMarkSent = paymentEmailOutboxRepository.markSent;
  const originalFind = orderRepository.findById;
  const originalSend = emailService.sendPaymentApproved;
  const event = {
    id: "outbox-1",
    order_id: "order-1",
    event_type: "payment_approved" as const,
    status: "processing" as const,
    attempts: 1,
    next_attempt_at: "2026-12-27T00:00:00.000Z",
    locked_until: "2026-12-27T00:05:00.000Z",
    sent_at: null,
    last_error: null,
    created_at: "2026-12-27T00:00:00.000Z",
    updated_at: "2026-12-27T00:00:00.000Z",
  };
  let sentOrder;
  let markedSent;
  paymentEmailOutboxRepository.claimPending = async () => [event];
  paymentEmailOutboxRepository.markSent = async (id) => {
    markedSent = id;
  };
  orderRepository.findById = async () => order;
  emailService.sendPaymentApproved = async (value) => {
    sentOrder = value;
  };

  try {
    await paymentEmailOutboxService.processPending();
    assert.equal(sentOrder, order);
    assert.equal(markedSent, "outbox-1");
  } finally {
    paymentEmailOutboxRepository.claimPending = originalClaim;
    paymentEmailOutboxRepository.markSent = originalMarkSent;
    orderRepository.findById = originalFind;
    emailService.sendPaymentApproved = originalSend;
  }
});

test("payment outbox schedules failed email delivery for retry", async () => {
  const originalClaim = paymentEmailOutboxRepository.claimPending;
  const originalScheduleRetry = paymentEmailOutboxRepository.scheduleRetry;
  const originalFind = orderRepository.findById;
  const originalSend = emailService.sendPaymentApproved;
  const event = {
    id: "outbox-2",
    order_id: "order-1",
    event_type: "payment_approved" as const,
    status: "processing" as const,
    attempts: 2,
    next_attempt_at: "2026-12-27T00:00:00.000Z",
    locked_until: "2026-12-27T00:05:00.000Z",
    sent_at: null,
    last_error: null,
    created_at: "2026-12-27T00:00:00.000Z",
    updated_at: "2026-12-27T00:00:00.000Z",
  };
  let scheduledEvent;
  paymentEmailOutboxRepository.claimPending = async () => [event];
  paymentEmailOutboxRepository.scheduleRetry = async (value) => {
    scheduledEvent = value;
  };
  orderRepository.findById = async () => order;
  emailService.sendPaymentApproved = async () => {
    throw new Error("SMTP unavailable");
  };

  try {
    await paymentEmailOutboxService.processPending();
    assert.equal(scheduledEvent, event);
  } finally {
    paymentEmailOutboxRepository.claimPending = originalClaim;
    paymentEmailOutboxRepository.scheduleRetry = originalScheduleRetry;
    orderRepository.findById = originalFind;
    emailService.sendPaymentApproved = originalSend;
  }
});

test("payment email escapes customer-controlled HTML", async () => {
  const originalSend = emailService.sendEmail;
  let sentMessage: string | undefined;
  emailService.sendEmail = async (_to, _subject, html) => {
    sentMessage = html;
  };

  try {
    await emailService.sendPaymentApproved({
      ...order,
      customer_name: '<img src=x onerror="alert(1)">&',
    });
    assert.ok(sentMessage);
    assert.match(sentMessage, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;&amp;/);
    assert.equal(sentMessage.includes("<img"), false);
  } finally {
    emailService.sendEmail = originalSend;
  }
});

test("each outbox event sends its own email", async () => {
  const originalClaim = paymentEmailOutboxRepository.claimPending;
  const originalMarkSent = paymentEmailOutboxRepository.markSent;
  const originalFind = orderRepository.findById;
  const originalSend = emailService.sendEmail;
  const types = ["payment_approved", "order_shipped", "sale_alert"] as const;
  const sent: Array<{ to: string; subject: string; html: string }> = [];
  const marked: string[] = [];
  paymentEmailOutboxRepository.claimPending = async () =>
    types.map((event_type) => ({
      id: event_type,
      order_id: "order-1",
      event_type,
      status: "processing",
      attempts: 1,
      next_attempt_at: "2026-12-27T00:00:00.000Z",
      locked_until: null,
      sent_at: null,
      last_error: null,
      created_at: "2026-12-27T00:00:00.000Z",
      updated_at: "2026-12-27T00:00:00.000Z",
    }));
  paymentEmailOutboxRepository.markSent = async (id) => {
    marked.push(id);
  };
  orderRepository.findById = async () => ({
    ...order,
    status: "enviado",
    carrier: "Servientrega",
    tracking_number: "<b>2100001</b>",
    stock_shortage: true,
    items: [
      {
        product_id: "p1",
        product_name: "Espejo <Ola>",
        quantity: 2,
        price: 1,
        image_url: null,
      },
    ],
  });
  emailService.sendEmail = async (to, subject, html) => {
    sent.push({ to, subject, html });
  };

  try {
    await paymentEmailOutboxService.processPending();
    assert.deepEqual(marked, [...types]);
    const [approved, shipped, alert] = sent;
    assert.ok(approved && shipped && alert);
    assert.equal(approved.to, order.customer_email);
    assert.match(approved.subject, /Pago confirmado/);
    assert.equal(shipped.to, order.customer_email);
    assert.match(shipped.html, /&lt;b&gt;2100001&lt;\/b&gt;/);
    assert.equal(alert.to, "ventas@example.com");
    assert.match(alert.html, /2 × Espejo &lt;Ola&gt;/);
    assert.match(alert.html, /No había inventario suficiente/);
  } finally {
    paymentEmailOutboxRepository.claimPending = originalClaim;
    paymentEmailOutboxRepository.markSent = originalMarkSent;
    orderRepository.findById = originalFind;
    emailService.sendEmail = originalSend;
  }
});

test("without an admin address the sale alert is skipped, not failed", async () => {
  const { EmailService } = require("../dist/infrastructure/email/emailService");
  const service = new EmailService({ adminRecipient: " " });
  await service.sendSaleAlert(order);
  // El correo al cliente sí exige la configuración.
  await assert.rejects(service.sendOrderShipped(order));
});

test("a shipping notice is discarded when the order is no longer shipped", async () => {
  const originalClaim = paymentEmailOutboxRepository.claimPending;
  const originalMarkSent = paymentEmailOutboxRepository.markSent;
  const originalDiscard = paymentEmailOutboxRepository.discard;
  const originalFind = orderRepository.findById;
  const originalSend = emailService.sendEmail;
  const outcome: string[] = [];
  let status: typeof order.status = "cancelado";
  paymentEmailOutboxRepository.claimPending = async () => [
    {
      id: "outbox-3",
      order_id: "order-1",
      event_type: "order_shipped",
      status: "processing",
      attempts: 2,
      next_attempt_at: "2026-12-27T00:00:00.000Z",
      locked_until: null,
      sent_at: null,
      last_error: null,
      created_at: "2026-12-27T00:00:00.000Z",
      updated_at: "2026-12-27T00:00:00.000Z",
    },
  ];
  paymentEmailOutboxRepository.markSent = async () => {
    outcome.push("marked");
  };
  paymentEmailOutboxRepository.discard = async (id) => {
    outcome.push(`discarded ${id}`);
  };
  orderRepository.findById = async () => ({ ...order, status });
  emailService.sendEmail = async () => {
    outcome.push("sent");
  };

  try {
    for (status of ["cancelado", "pagado", "enviado", "entregado"] as const) {
      await paymentEmailOutboxService.processPending();
    }
    assert.deepEqual(outcome, [
      "discarded outbox-3",
      "discarded outbox-3",
      "sent",
      "marked",
      "sent",
      "marked",
    ]);
  } finally {
    paymentEmailOutboxRepository.claimPending = originalClaim;
    paymentEmailOutboxRepository.markSent = originalMarkSent;
    paymentEmailOutboxRepository.discard = originalDiscard;
    orderRepository.findById = originalFind;
    emailService.sendEmail = originalSend;
  }
});
