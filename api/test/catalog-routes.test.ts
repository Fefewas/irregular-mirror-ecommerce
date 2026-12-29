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
const categoryService: typeof import("../src/main/container").categoryService =
  require("../dist/main/container").categoryService;
const productService: typeof import("../src/main/container").productService =
  require("../dist/main/container").productService;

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

test("GET /api/categories returns the service data", async () => {
  const originalGetAll = categoryService.getAll;
  categoryService.getAll = async () => [
    {
      id: "category-1",
      name: "Espejos",
      slug: "espejos",
    },
  ] as Awaited<ReturnType<typeof originalGetAll>>;

  try {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/categories`);
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), {
        success: true,
        data: [{ id: "category-1", name: "Espejos", slug: "espejos" }],
      });
    });
  } finally {
    categoryService.getAll = originalGetAll;
  }
});

test("GET /api/products validates and converts filter query values", async () => {
  const originalGetAll = productService.getAll;
  let receivedFilters: Parameters<typeof productService.getAll>[0] | undefined;
  productService.getAll = async (filters) => {
    receivedFilters = filters;
    return [];
  };

  try {
    await withServer(async (baseUrl) => {
      const response = await fetch(
        `${baseUrl}/api/products?active=true&featured=true&sort=price_desc`,
      );
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { success: true, data: [] });
      assert.deepEqual({ ...receivedFilters }, {
        active: true,
        featured: true,
        sort: "price_desc",
      });

      const invalidResponse = await fetch(
        `${baseUrl}/api/products?active=true&sort=unknown`,
      );
      assert.equal(invalidResponse.status, 400);
      assert.equal((await invalidResponse.json()).success, false);
    });
  } finally {
    productService.getAll = originalGetAll;
  }
});

test("inactive products are only visible to an administrator", async () => {
  const originalFindWithFilters = productRepository.findWithFilters;
  const originalFindBySlug = productRepository.findBySlug;
  const inactive = { id: "p1", name: "Sin publicar", is_active: false };
  productRepository.findWithFilters = async ({ active } = {}) =>
    (active ? [] : [inactive]) as unknown as Awaited<
      ReturnType<typeof originalFindWithFilters>
    >;
  productRepository.findBySlug = async () =>
    inactive as unknown as Awaited<ReturnType<typeof originalFindBySlug>>;
  const token = jwt.sign(
    { sub: "test-admin", username: "test-admin", role: "admin" },
    process.env.JWT_SECRET,
  );

  try {
    await withServer(async (baseUrl) => {
      for (const query of [
        "",
        "?active=false",
        "?featured=true",
        "?active=true&active=false",
      ]) {
        const response = await fetch(`${baseUrl}/api/products${query}`);
        assert.equal(response.status, 401, query);
        assert.equal((await response.text()).includes("Sin publicar"), false);
      }

      const store = await fetch(`${baseUrl}/api/products?active=true`);
      assert.deepEqual((await store.json()).data, []);

      const slug = await fetch(`${baseUrl}/api/products/sin-publicar`);
      assert.equal(slug.status, 404);

      const admin = await fetch(`${baseUrl}/api/products`, {
        headers: { authorization: `Bearer ${token}` },
      });
      assert.equal(admin.status, 200);
      assert.deepEqual((await admin.json()).data, [inactive]);
    });
  } finally {
    productRepository.findWithFilters = originalFindWithFilters;
    productRepository.findBySlug = originalFindBySlug;
  }
});

test("catalog write routes still require authorization", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/categories`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Espejos", slug: "espejos" }),
    });

    assert.equal(response.status, 401);
  });
});

test("authorized product creation validates input and applies schema defaults", async () => {
  const originalCreate = productService.create;
  let receivedProduct:
    | Parameters<typeof productService.create>[0]
    | undefined;
  productService.create = async (product) => {
    receivedProduct = product;
    return { id: "product-1", ...product } as Awaited<
      ReturnType<typeof originalCreate>
    >;
  };
  const token = jwt.sign(
    { sub: "test-admin", username: "test-admin", role: "admin" },
    process.env.JWT_SECRET,
  );

  try {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/products`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ name: "Espejo", price: 100 }),
      });

      assert.equal(response.status, 201);
      assert.deepEqual(receivedProduct, {
        name: "Espejo",
        price: 100,
        images: [],
        stock: 0,
        is_featured: false,
        is_active: true,
      });

      const invalidResponse = await fetch(`${baseUrl}/api/products`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ name: "", price: -1 }),
      });
      assert.equal(invalidResponse.status, 400);
    });
  } finally {
    productService.create = originalCreate;
  }
});

test("product service reports a missing slug result", async () => {
  const originalFindBySlug = productRepository.findBySlug;
  productRepository.findBySlug = async () => null;

  try {
    await assert.rejects(productService.getBySlug("not-found"), {
      message: "Producto no encontrado.",
    });
  } finally {
    productRepository.findBySlug = originalFindBySlug;
  }
});

test("category deletion uses the category repository", async () => {
  const originalFindById = categoryRepository.findById;
  const originalDelete = categoryRepository.delete;
  let deletedId;
  categoryRepository.findById = async () =>
    ({ id: "category-1" }) as Awaited<ReturnType<typeof originalFindById>>;
  categoryRepository.delete = async (id) => {
    deletedId = id;
  };

  try {
    await categoryService.delete("category-1");
    assert.equal(deletedId, "category-1");
  } finally {
    categoryRepository.findById = originalFindById;
    categoryRepository.delete = originalDelete;
  }
});
