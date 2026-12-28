import assert = require("node:assert/strict");
import { once } from "node:events";
import { test } from "node:test";

process.env.SUPABASE_URL = "https://example.invalid";
process.env.SUPABASE_SECRET_KEY = "test-only-key";
process.env.JWT_SECRET = "test-only-secret";
process.env.JWT_EXPIRES_IN = "1h";
process.env.ADMIN_USERNAME = "test-admin";
process.env.ADMIN_PASSWORD = "test-password";

const app: typeof import("../src/app") = require("../dist/app");
const gateway: typeof import("../src/main/container").wompiGateway =
  require("../dist/main/container").wompiGateway;

test("transaction status exposes only reference and status", async () => {
  const original = gateway.getTransaction;
  gateway.getTransaction = async (id) => ({
    id,
    reference: "IM-20261228-ABC123",
    status: "APPROVED",
    amount_in_cents: 100,
    currency: "COP",
  });
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}/api/payments/transactions`;

  try {
    const response = await fetch(`${base}/1-2-3`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      success: true,
      data: { reference: "IM-20261228-ABC123", status: "APPROVED" },
    });
    assert.equal((await fetch(`${base}/no%20valido`)).status, 400);
  } finally {
    server.close();
    gateway.getTransaction = original;
  }
});
