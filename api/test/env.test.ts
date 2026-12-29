import assert = require("node:assert/strict");
import { spawnSync } from "node:child_process";
import fs = require("node:fs");
import os = require("node:os");
import path = require("node:path");
import { test } from "node:test";

const apiDirectory = path.resolve(__dirname, "..");

function loadEnvironment(environment: NodeJS.ProcessEnv) {
  return spawnSync(
    process.execPath,
    ["-e", "require('./dist/infrastructure/config/env.js')"],
    {
      cwd: apiDirectory,
      encoding: "utf8",
      env: {
        PATH: process.env.PATH,
        DOTENV_CONFIG_PATH: "/dev/null",
        ...environment,
      },
    },
  );
}

test("environment config reports a missing Supabase URL", () => {
  const result = loadEnvironment({});

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /SUPABASE_URL/);
});

test("environment config rejects an invalid port", () => {
  const result = loadEnvironment({
    PORT: "invalid",
    SUPABASE_URL: "https://example.invalid",
    SUPABASE_SECRET_KEY: "test-only",
  });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /PORT debe ser un puerto válido/);
});

test("environment config requires JWT and administrator credentials", () => {
  const completeEnvironment = {
    SUPABASE_URL: "https://example.invalid",
    SUPABASE_SECRET_KEY: "test-only",
    JWT_SECRET: "test-only",
    JWT_EXPIRES_IN: "1h",
    ADMIN_USERNAME: "test-admin",
    ADMIN_PASSWORD: "test-only",
  };

  const requiredVariables: Array<keyof typeof completeEnvironment> = [
    "JWT_SECRET",
    "JWT_EXPIRES_IN",
    "ADMIN_USERNAME",
    "ADMIN_PASSWORD",
  ];

  for (const variable of requiredVariables) {
    const environment = { ...completeEnvironment };
    delete environment[variable];
    const result = loadEnvironment(environment);

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, new RegExp(variable));
  }
});

test("environment config rejects an invalid JWT expiration", () => {
  const result = loadEnvironment({
    SUPABASE_URL: "https://example.invalid",
    SUPABASE_SECRET_KEY: "test-only",
    JWT_SECRET: "test-only",
    JWT_EXPIRES_IN: "never",
    ADMIN_USERNAME: "test-admin",
    ADMIN_PASSWORD: "test-only",
  });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /JWT_EXPIRES_IN/);
});

test("environment config reads .env.local before .env", (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "env-test-"));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  fs.writeFileSync(path.join(directory, ".env.local"), "SUPABASE_URL=https://local.invalid\n");
  fs.writeFileSync(
    path.join(directory, ".env"),
    [
      "SUPABASE_URL=https://fallback.invalid",
      "SUPABASE_SECRET_KEY=test-only",
      "JWT_SECRET=test-only",
      "JWT_EXPIRES_IN=1h",
      "ADMIN_USERNAME=test-admin",
      "ADMIN_PASSWORD=test-only",
    ].join("\n"),
  );

  const modulePath = path.join(apiDirectory, "dist/infrastructure/config/env.js");
  const result = spawnSync(
    process.execPath,
    ["-e", `console.log(require(${JSON.stringify(modulePath)}).supabase)`],
    { cwd: directory, encoding: "utf8", env: { PATH: process.env.PATH } },
  );

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /https:\/\/local\.invalid/);
  assert.match(result.stdout, /test-only/);
});

test("environment config rejects a FRONTEND_URL that is not a full URL", () => {
  for (const value of ["*", "mitienda.com", "https://ok.test,localhost:5173"]) {
    const result = loadEnvironment({ FRONTEND_URL: value });

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /FRONTEND_URL debe contener/);
  }
});
