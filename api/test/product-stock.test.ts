import assert = require("node:assert/strict");
import { once } from "node:events";
import { test } from "node:test";

process.env.SUPABASE_URL = "https://example.invalid";
process.env.SUPABASE_SECRET_KEY = "test-only-key";
process.env.JWT_SECRET = "test-only-secret";
process.env.JWT_EXPIRES_IN = "1h";
process.env.ADMIN_USERNAME = "test-admin";
process.env.ADMIN_PASSWORD = "test-password";

const jwt = require("jsonwebtoken");
const app: typeof import("../src/app") = require("../dist/app");
const productRepository: typeof import("../src/main/container").productRepository =
  require("../dist/main/container").productRepository;

const id = "60d2a52b-8848-4a7f-bddd-7eb2bb99a124";

/** Hace un PUT contra un producto simulado que hoy tiene `stock` unidades. */
async function put(stock: number, body: Record<string, unknown>) {
  const { findById, update } = productRepository;
  const writes: Record<string, unknown>[] = [];
  productRepository.findById = async () =>
    ({ id, stock }) as Awaited<ReturnType<typeof findById>>;
  productRepository.update = async (_id, data, expectedStock) => {
    if (expectedStock !== undefined && expectedStock !== stock) return null;
    writes.push(data);
    return { id } as Awaited<ReturnType<typeof update>>;
  };
  const server = app.listen(0);
  await once(server, "listening");
  try {
    const address = server.address() as { port: number };
    const token = jwt.sign(
      { username: "test-admin", role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" },
    );
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/products/${id}`,
      {
        method: "PUT",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      },
    );
    return { status: response.status, json: await response.json(), writes };
  } finally {
    server.close();
    productRepository.findById = findById;
    productRepository.update = update;
  }
}

test("editing without touching stock leaves stock and other omitted fields alone", async () => {
  const { status, writes } = await put(7, { name: "Espejo", price: 100 });
  assert.equal(status, 200);
  assert.deepEqual(writes, [{ name: "Espejo", price: 100 }]);
});

test("a stock change based on a stale quantity is rejected", async () => {
  const { status, json, writes } = await put(7, { stock: 12, expected_stock: 10 });
  assert.equal(status, 409);
  assert.equal(json.error.code, "PRODUCT_STOCK_CHANGED");
  assert.deepEqual(writes, []);
});

test("a stock change based on the current quantity is saved", async () => {
  const { status, writes } = await put(7, { stock: 12, expected_stock: 7 });
  assert.equal(status, 200);
  assert.deepEqual(writes, [{ stock: 12 }]);
});

test("stock cannot be overwritten without saying which quantity was seen", async () => {
  const { status } = await put(7, { stock: 12 });
  assert.equal(status, 400);
});

test("visibility changes alone, without resending name or price", async () => {
  const { status, writes } = await put(7, { is_active: false });
  assert.equal(status, 200);
  assert.deepEqual(writes, [{ is_active: false }]);
  assert.equal((await put(7, {})).status, 400);
});
