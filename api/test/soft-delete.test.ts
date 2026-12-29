import assert = require("node:assert/strict");
import { test } from "node:test";

process.env.SUPABASE_URL = "https://example.supabase.co";
process.env.SUPABASE_SECRET_KEY = "test-secret-key";
process.env.JWT_SECRET = "test-jwt-secret";
process.env.JWT_EXPIRES_IN = "1h";
process.env.ADMIN_USERNAME = "test-admin";
process.env.ADMIN_PASSWORD = "test-password";

const supabase: typeof import("../src/infrastructure/persistence/supabaseClient") =
  require("../dist/infrastructure/persistence/supabaseClient");
const productRepository: typeof import("../src/main/container").productRepository =
  require("../dist/main/container").productRepository;
const categoryRepository: typeof import("../src/main/container").categoryRepository =
  require("../dist/main/container").categoryRepository;
const productService: typeof import("../src/main/container").productService =
  require("../dist/main/container").productService;
const productSchema: typeof import("../src/presentation/http/validators/productValidator") =
  require("../dist/presentation/http/validators/productValidator");

function recordQueries() {
  const calls: unknown[][] = [];
  const query = {
    select: () => query,
    order: () => query,
    eq: () => query,
    not: (...args: unknown[]) => {
      calls.push(args);
      return query;
    },
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve({ data: [], error: null }).then(resolve),
  };
  return { calls, from: () => query };
}

test("product and category listings exclude soft-deleted rows", async () => {
  const originalFrom = supabase.from;
  const stub = recordQueries();
  supabase.from = stub.from as unknown as typeof supabase.from;

  try {
    await productRepository.findWithFilters({});
    await categoryRepository.findAll();
    assert.deepEqual(stub.calls, [
      ["is_deleted", "is", true],
      ["is_deleted", "is", true],
    ]);
  } finally {
    supabase.from = originalFrom;
  }
});

test("a soft-deleted product is not returned by slug", async () => {
  const originalFindBySlug = productRepository.findBySlug;
  productRepository.findBySlug = async () =>
    ({ id: "p1", is_active: true, is_deleted: true }) as Awaited<
      ReturnType<typeof originalFindBySlug>
    >;

  try {
    await assert.rejects(productService.getBySlug("espejo"), /no encontrado/);
  } finally {
    productRepository.findBySlug = originalFindBySlug;
  }
});

test("products accept cleared optional numbers and uuid v5 categories", () => {
  const { error } = productSchema.validate({
    name: "Espejo",
    price: 100,
    compare_at_price: null,
    weight: null,
    category_id: "886313e1-3b8a-5372-9b90-0c9aee199e5d",
  });
  assert.equal(error, undefined);
});
