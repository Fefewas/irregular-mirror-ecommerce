import assert = require("node:assert/strict");
import { test } from "node:test";
const errorHandler = require("../dist/presentation/http/middlewares/errorHandler");

test("error handler returns the established error response shape", () => {
  let status: number | undefined;
  let body: unknown;
  const response = {
    status(code: number) {
      status = code;
      return this;
    },
    json(value: unknown) {
      body = value;
    },
  };
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    errorHandler(new Error("Fallo de prueba"), {}, response, () => {});
  } finally {
    console.error = originalConsoleError;
  }

  assert.equal(status, 500);
  assert.deepEqual(body, {
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Fallo de prueba",
      status: 500,
    },
  });
});
