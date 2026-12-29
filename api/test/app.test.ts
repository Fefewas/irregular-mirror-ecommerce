import assert = require("node:assert/strict");
import { once } from "node:events";
import { test } from "node:test";

process.env.SUPABASE_URL = "https://example.invalid";
process.env.SUPABASE_SECRET_KEY = "test-only-key";
process.env.JWT_SECRET = "test-only-secret";
process.env.JWT_EXPIRES_IN = "1h";
process.env.ADMIN_USERNAME = "test-admin";
process.env.ADMIN_PASSWORD = "test-password";
process.env.FRONTEND_URL = "https://tienda.test/, https://tienda.pages.test";

const app: typeof import("../src/app") = require("../dist/app");

test("GET / returns the API health response", async () => {
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address();

  assert.ok(address && typeof address !== "string");

  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      success: true,
      message: "Irregular Mirror API",
    });
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test("CORS only allows the configured frontend origins", async () => {
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const allowedOrigin = async (origin: string) => {
    const response = await fetch(`http://127.0.0.1:${address.port}/api/products`, {
      method: "OPTIONS",
      headers: {
        origin,
        "access-control-request-method": "PUT",
        "access-control-request-headers": "authorization,content-type",
      },
    });
    return response.headers.get("access-control-allow-origin");
  };

  try {
    for (const origin of ["https://tienda.test", "https://tienda.pages.test"]) {
      assert.equal(await allowedOrigin(origin), origin);
    }
    assert.equal(await allowedOrigin("https://otro.test"), null);
  } finally {
    server.close();
  }
});
