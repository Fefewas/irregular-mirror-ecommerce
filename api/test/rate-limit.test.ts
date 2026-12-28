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

test("repeated failed logins are blocked, successful ones are not counted", async () => {
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const login = (password: string) =>
    fetch(`http://127.0.0.1:${address.port}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "test-admin", password }),
    });
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    for (let i = 0; i < 6; i++) {
      assert.equal((await login("test-password")).status, 200);
    }
    for (let i = 0; i < 5; i++) {
      assert.equal((await login("incorrecta")).status, 401);
    }
    const blocked = await login("test-password");
    assert.equal(blocked.status, 429);
    assert.equal((await blocked.json()).error.code, "TOO_MANY_REQUESTS");
  } finally {
    console.error = originalConsoleError;
    server.close();
  }
});
