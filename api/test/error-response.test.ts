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
const categoryRepository: typeof import("../src/main/container").categoryRepository =
  require("../dist/main/container").categoryRepository;
const productRepository: typeof import("../src/main/container").productRepository =
  require("../dist/main/container").productRepository;

const token = jwt.sign(
  { username: "test-admin", role: "admin" },
  "test-only-secret",
);

async function request(path: string, init: RequestInit = {}) {
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  try {
    const response = await fetch(`http://127.0.0.1:${address.port}${path}`, {
      ...init,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
    });
    return { status: response.status, body: await response.json() };
  } finally {
    server.close();
  }
}

function assertError(
  result: { status: number; body: any },
  status: number,
  code: string,
) {
  assert.equal(result.status, status);
  assert.equal(result.body.success, false);
  assert.equal(result.body.error.status, status);
  assert.equal(result.body.error.code, code);
}

test("routing, parsing and validation errors share one shape", async () => {
  assertError(await request("/nope"), 404, "ROUTE_NOT_FOUND");
  assertError(
    await request("/api/auth/login", { method: "POST", body: "{" }),
    400,
    "INVALID_JSON",
  );

  const invalid = await request("/api/auth/login", {
    method: "POST",
    body: "{}",
  });
  assertError(invalid, 400, "VALIDATION_ERROR");
  assert.equal(invalid.body.error.details[0].field, "username");
});

test("missing and duplicated resources are 404 and 409, not 500", async () => {
  const originalProduct = productRepository.findById;
  const originalSlug = categoryRepository.findBySlug;
  productRepository.findById = async () => null;
  categoryRepository.findBySlug = async () =>
    ({ id: "c1" }) as Awaited<ReturnType<typeof originalSlug>>;
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    assertError(
      await request("/api/products/p1", { method: "PATCH" }),
      404,
      "PRODUCT_NOT_FOUND",
    );
    assertError(
      await request("/api/categories", {
        method: "POST",
        body: JSON.stringify({ name: "Redondos", slug: "redondos" }),
      }),
      409,
      "CATEGORY_SLUG_TAKEN",
    );
  } finally {
    productRepository.findById = originalProduct;
    categoryRepository.findBySlug = originalSlug;
    console.error = originalConsoleError;
  }
});
