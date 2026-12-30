import assert = require("node:assert/strict");
import { once } from "node:events";
import { test } from "node:test";
import { inspect } from "node:util";

process.env.SUPABASE_URL = "https://example.invalid";
process.env.SUPABASE_SECRET_KEY = "test-only-key";
process.env.JWT_SECRET = "test-only-secret";
process.env.JWT_EXPIRES_IN = "1h";
process.env.ADMIN_USERNAME = "test-admin";
process.env.ADMIN_PASSWORD = "test-password";

const jwt = require("jsonwebtoken");
const app: typeof import("../src/app") = require("../dist/app");
const categoryService: typeof import("../src/main/container").categoryService =
  require("../dist/main/container").categoryService;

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

function createToken(claims: object, options: object = {}) {
  return jwt.sign(claims, process.env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: "1h",
    ...options,
  });
}

async function postCategory(baseUrl: string, token?: string) {
  return fetch(`${baseUrl}/api/categories`, {
    method: "POST",
    headers: {
      ...(token ? { authorization: token } : {}),
      "content-type": "application/json",
    },
    body: JSON.stringify({ name: "Espejos", slug: "espejos" }),
  });
}

test("admin login returns a signed, expiring token without credentials", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: "test-admin",
        password: "test-password",
      }),
    });

    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.success, true);
    assert.equal(body.data.expiresIn, "1h");
    assert.equal(
      JSON.stringify(body).includes("test-password"),
      false,
    );
    assert.equal(JSON.stringify(body).includes("test-only-secret"), false);
    assert.deepEqual(
      (({ username, role }) => ({ username, role }))(
        jwt.verify(body.data.token, process.env.JWT_SECRET, {
          algorithms: ["HS256"],
        }),
      ),
      { username: "test-admin", role: "admin" },
    );
  });
});

test("login rejects invalid credentials and malformed input", async () => {
  const originalConsoleError = console.error;
  let loggedErrors = "";
  console.error = (...values) => {
    loggedErrors += values.map((value) => inspect(value)).join(" ");
  };

  try {
    await withServer(async (baseUrl) => {
      const invalidCredentials = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          username: "test-admin",
          password: "wrong-password",
        }),
      });

      assert.equal(invalidCredentials.status, 401);
      const error = await invalidCredentials.json();
      assert.equal(error.success, false);
      assert.equal(error.error.code, "INVALID_CREDENTIALS");
      assert.equal(JSON.stringify(error).includes("wrong-password"), false);

      const invalidBody = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username: "test-admin" }),
      });
      assert.equal(invalidBody.status, 400);
    });
  } finally {
    console.error = originalConsoleError;
  }

  assert.equal(loggedErrors.includes("wrong-password"), false);
  assert.equal(loggedErrors.includes("test-only-secret"), false);
});

test("admin routes reject absent, malformed, expired, and non-admin tokens", async () => {
  const tokens = [
    undefined,
    "Basic abc",
    "Bearer abc extra",
    `Bearer ${createToken({ username: "test-admin", role: "admin" }, { expiresIn: -1 })}`,
    `Bearer ${createToken({ username: "test-admin", role: "customer" })}`,
    `Bearer ${createToken({ role: "admin" })}`,
  ];

  await withServer(async (baseUrl) => {
    for (const token of tokens) {
      const response = await postCategory(baseUrl, token);
      assert.equal(response.status, 401);
      assert.equal((await response.json()).success, false);
    }
  });
});

test("every administrative route rejects requests without a token", async () => {
  const protectedOperations: Array<[string, string]> = [
    ["POST", "/api/categories"],
    ["PUT", "/api/categories/category-1"],
    ["PATCH", "/api/categories/category-1"],
    ["POST", "/api/products"],
    ["PUT", "/api/products/product-1"],
    ["PATCH", "/api/products/product-1"],
    ["POST", "/api/products/upload-image"],
    ["PUT", "/api/shipping-rates/Antioquia"],
    ["GET", "/api/shipping-settings"],
    ["PUT", "/api/shipping-settings"],
    ["PUT", "/api/shipping-settings/zones/urbano"],
    ["GET", "/api/orders"],
    ["GET", "/api/orders/order-1"],
    ["PATCH", "/api/orders/order-1/status"],
  ];

  await withServer(async (baseUrl) => {
    for (const [method, path] of protectedOperations) {
      const response = await fetch(`${baseUrl}${path}`, { method });
      assert.equal(response.status, 401, `${method} ${path}`);
    }
  });
});

test("a valid admin token authorizes category creation", async () => {
  const originalCreate = categoryService.create;
  categoryService.create = async (category) => ({
    id: "category-1",
    ...category,
  }) as Awaited<ReturnType<typeof originalCreate>>;

  try {
    await withServer(async (baseUrl) => {
      const response = await postCategory(
        baseUrl,
        `Bearer ${createToken({ username: "test-admin", role: "admin" })}`,
      );

      assert.equal(response.status, 201);
      assert.equal((await response.json()).success, true);
    });
  } finally {
    categoryService.create = originalCreate;
  }
});
