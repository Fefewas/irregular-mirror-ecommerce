import assert = require("node:assert/strict");
import { once } from "node:events";
import { test } from "node:test";

process.env.SUPABASE_URL = "https://example.invalid";
process.env.SUPABASE_SECRET_KEY = "test-only-key";
process.env.JWT_SECRET = "test-only-secret";
process.env.JWT_EXPIRES_IN = "1h";
process.env.ADMIN_USERNAME = "test-admin";
process.env.ADMIN_PASSWORD = "test-password";
const testJwtSecret = "test-only-secret";

const jwt = require("jsonwebtoken");
const app: typeof import("../src/app") = require("../dist/app");
const storageService: typeof import("../src/main/container").storageService =
  require("../dist/main/container").storageService;

const token = jwt.sign(
  { username: "test-admin", role: "admin" },
  testJwtSecret,
  { algorithm: "HS256", expiresIn: "1h" },
);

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

function imageForm(
  buffer: Buffer,
  mimeType = "image/png",
  fileName = "image.png",
) {
  const form = new FormData();
  const imageBytes = new Uint8Array(buffer.length);
  imageBytes.set(buffer);
  form.append(
    "image",
    new Blob([imageBytes.buffer], { type: mimeType }),
    fileName,
  );
  return form;
}

function uploadRequest(
  baseUrl: string,
  body?: FormData,
) {
  return fetch(`${baseUrl}/api/products/upload-image`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
    body,
  });
}

test("image upload reports a missing file", async () => {
  await withServer(async (baseUrl) => {
    const response = await uploadRequest(baseUrl);
    assert.equal(response.status, 400);
    assert.equal((await response.json()).success, false);
  });
});

test("image upload rejects unsupported MIME types before storage", async () => {
  const originalUpload = storageService.uploadProductImage;
  let wasUploaded = false;
  storageService.uploadProductImage = async () => {
    wasUploaded = true;
    return "https://example.invalid/image";
  };

  try {
    await withServer(async (baseUrl) => {
      const response = await uploadRequest(
        baseUrl,
        imageForm(Buffer.from("plain text"), "text/plain", "note.txt"),
      );

      assert.equal(response.status, 400);
      assert.equal(wasUploaded, false);
    });
  } finally {
    storageService.uploadProductImage = originalUpload;
  }
});

test("image upload rejects content that does not match its declared MIME type", async () => {
  await withServer(async (baseUrl) => {
    const response = await uploadRequest(
      baseUrl,
      imageForm(Buffer.from("not an image")),
    );

    assert.equal(response.status, 400);
    const body = await response.json();
    assert.equal(body.error.code, "INVALID_IMAGE");
  });
});

test("image upload enforces the 5 MB file-size limit", async () => {
  const oversizedImage = Buffer.alloc(5 * 1024 * 1024 + 1);

  await withServer(async (baseUrl) => {
    const response = await uploadRequest(baseUrl, imageForm(oversizedImage));
    assert.equal(response.status, 413);
    assert.equal((await response.json()).success, false);
  });
});

test("valid image upload preserves response contract and uses storage service", async () => {
  const originalUpload = storageService.uploadProductImage;
  let receivedFile: import("../src/domain/image").UploadedImage | undefined;
  storageService.uploadProductImage = async (file) => {
    receivedFile = file;
    return "https://example.invalid/products/image.png";
  };
  const pngBytes = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00,
  ]);

  try {
    await withServer(async (baseUrl) => {
      const response = await uploadRequest(baseUrl, imageForm(pngBytes));

      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), {
        success: true,
        message: "Imagen subida correctamente",
        data: { url: "https://example.invalid/products/image.png" },
      });
      assert.equal(receivedFile?.mimetype, "image/png");
      assert.deepEqual(receivedFile?.buffer, pngBytes);
    });
  } finally {
    storageService.uploadProductImage = originalUpload;
  }
});
