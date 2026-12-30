import assert = require("node:assert/strict");
import { createHash } from "node:crypto";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

process.env.SUPABASE_URL = "https://example.invalid";
process.env.SUPABASE_SECRET_KEY = "test-only-key";
process.env.JWT_SECRET = "test-only-secret";
process.env.JWT_EXPIRES_IN = "1h";
process.env.ADMIN_USERNAME = "test-admin";
process.env.ADMIN_PASSWORD = "test-password";
process.env.WOMPI_PUBLIC_KEY = "test-only-public-key";
process.env.WOMPI_INTEGRITY_KEY = "test-only-integrity-key";

const jwt = require("jsonwebtoken");
const app: typeof import("../src/app") = require("../dist/app");
const orderRepository: typeof import("../src/main/container").orderRepository =
  require("../dist/main/container").orderRepository;
const productRepository: typeof import("../src/main/container").productRepository =
  require("../dist/main/container").productRepository;
const orderService: typeof import("../src/main/container").orderService =
  require("../dist/main/container").orderService;

const { DATA_POLICY_VERSION }: typeof import("../src/domain/order") =
  require("../dist/domain/order");

const productId = "60d2a52b-8848-4a7f-bddd-7eb2bb99a124";
const customerDetails = {
  customer_name: "Ana Pérez",
  customer_email: "ana@example.com",
  customer_phone: "+57 300 555 0101",
  shipping_address: "Calle 10 # 20-30",
  shipping_city: "Bogotá",
  shipping_department: "Bogotá D.C.",
  shipping_notes: "Entregar en recepción",
  expected_shipping_cost: 25000,
  expected_subtotal: 100000,
  accepts_data_policy: true,
  data_policy_version: DATA_POLICY_VERSION,
};

const shippingRepository: typeof import("../src/main/container").shippingRepository =
  require("../dist/main/container").shippingRepository;

/** Costo por caja; la fórmula se prueba en shipping.test.ts. */
let shippingCost: number | null = 25000;
shippingRepository.findByDepartment = async (department) =>
  department === "Bogotá D.C."
    ? {
        department,
        zone: shippingCost === null ? null : "urbano",
        updated_at: "2026-12-30T00:00:00Z",
      }
    : null;
shippingRepository.findZones = async () => [
  {
    zone: "urbano",
    first_kg: shippingCost ?? 0,
    extra_kg: 0,
    heavy_min: null,
    heavy_per_kg: null,
  },
];
shippingRepository.findSettings = async () => ({
  light_max_kg: 6,
  light_factor: 222,
  heavy_factor: 400,
  insurance_pct: 0,
  light_insurance_min: 0,
  heavy_insurance_min: 0,
  packing_cost: 0,
  margin_pct: 0,
  rounding: 1,
  max_side_cm: 250,
  max_weight_kg: 150,
});
const packed = {
  package_length_cm: 50,
  package_width_cm: 50,
  package_height_cm: 10,
  package_weight_kg: 3,
};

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

async function createOrderRequest(
  baseUrl: string,
  body: Record<string, unknown>,
) {
  return fetch(`${baseUrl}/api/orders`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function adminToken() {
  return jwt.sign(
    { username: "test-admin", role: "admin" },
    process.env.JWT_SECRET,
    { algorithm: "HS256", expiresIn: "1h" },
  );
}

test("order creation totals server-side product prices and Wompi amount", async () => {
  const originalFindByIds = productRepository.findByIds;
  const originalCreate = orderRepository.create;
  let queriedProductIds: string[] | undefined;
  let insertedOrder:
    | Parameters<typeof orderRepository.create>[0]
    | undefined;

  productRepository.findByIds = async (ids) => {
    queriedProductIds = ids;
    return [
      {
        id: productId,
        name: "Espejo",
        price: 125000,
        ...packed,
        stock: 5,
        is_active: true,
        images: ["https://example.invalid/image.png"],
      },
    ] as Awaited<ReturnType<typeof originalFindByIds>>;
  };
  orderRepository.create = async (order) => {
    insertedOrder = order;
    return {
      id: "order-1",
      payment_reference: null,
      created_at: "2026-12-27T00:00:00.000Z",
      ...order,
    } as Awaited<ReturnType<typeof originalCreate>>;
  };

  try {
    await withServer(async (baseUrl) => {
      const response = await createOrderRequest(baseUrl, {
        ...customerDetails,
        expected_subtotal: 375000,
        expected_shipping_cost: 75000,
        items: [
          { product_id: productId, quantity: 1 },
          { product_id: productId, quantity: 2 },
        ],
      });

      assert.equal(response.status, 201);
      const body = await response.json();
      assert.equal(body.success, true);
      assert.deepEqual(queriedProductIds, [productId]);
      assert.equal(insertedOrder?.subtotal, 375000);
      assert.equal(insertedOrder?.shipping_cost, 75000);
      assert.equal(insertedOrder?.total, 450000);
      assert.ok(insertedOrder?.data_policy_accepted_at);
      assert.equal(insertedOrder?.data_policy_version, DATA_POLICY_VERSION);
      assert.equal(body.data.order.items[0].price, 125000);
      assert.equal(body.data.wompi.amountInCents, 45000000);
      assert.equal(body.data.wompi.currency, "COP");
    });
  } finally {
    productRepository.findByIds = originalFindByIds;
    orderRepository.create = originalCreate;
  }
});

test("order creation rejects an empty cart before querying products", async () => {
  await withServer(async (baseUrl) => {
    const response = await createOrderRequest(baseUrl, {
      ...customerDetails,
      items: [],
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).success, false);
  });
});

test("order creation rejects unavailable and over-stock products without persisting", async () => {
  const originalFindByIds = productRepository.findByIds;
  const originalCreate = orderRepository.create;
  let currentProduct:
    | Awaited<ReturnType<typeof productRepository.findByIds>>[number]
    | undefined;
  let createCalls = 0;
  productRepository.findByIds = async () => (currentProduct ? [currentProduct] : []);
  orderRepository.create = async () => {
    createCalls += 1;
    throw new Error("No se esperaba persistencia");
  };

  try {
    await withServer(async (baseUrl) => {
      const missingProduct = await createOrderRequest(baseUrl, {
        ...customerDetails,
        items: [{ product_id: productId, quantity: 1 }],
      });
      assert.equal(missingProduct.status, 404);

      currentProduct = {
        id: productId,
        name: "Espejo",
        price: 100,
        stock: 10,
        is_active: false,
        is_deleted: false,
        images: [],
      } as unknown as NonNullable<typeof currentProduct>;
      const inactiveProduct = await createOrderRequest(baseUrl, {
        ...customerDetails,
        items: [{ product_id: productId, quantity: 1 }],
      });
      assert.equal(inactiveProduct.status, 409);

      currentProduct!.is_active = true;
      currentProduct!.is_deleted = true;
      const deletedProduct = await createOrderRequest(baseUrl, {
        ...customerDetails,
        items: [{ product_id: productId, quantity: 1 }],
      });
      assert.equal(deletedProduct.status, 409);

      currentProduct!.is_deleted = false;
      currentProduct!.stock = 3;
      const duplicateItemsExceedStock = await createOrderRequest(baseUrl, {
        ...customerDetails,
        items: [
          { product_id: productId, quantity: 2 },
          { product_id: productId, quantity: 2 },
        ],
      });
      assert.equal(duplicateItemsExceedStock.status, 409);
      assert.equal(createCalls, 0);
    });
  } finally {
    productRepository.findByIds = originalFindByIds;
    orderRepository.create = originalCreate;
  }
});

test("order creation surfaces persistence failures", async () => {
  const originalFindByIds = productRepository.findByIds;
  const originalCreate = orderRepository.create;
  productRepository.findByIds = async () => [
    {
      id: productId,
      name: "Espejo",
      price: 100000,
      ...packed,
      stock: 2,
      is_active: true,
      is_deleted: false,
      images: [],
    },
  ] as unknown as Awaited<ReturnType<typeof originalFindByIds>>;
  orderRepository.create = async () => {
    throw new Error("database write failed");
  };

  try {
    await withServer(async (baseUrl) => {
      const response = await createOrderRequest(baseUrl, {
        ...customerDetails,
        items: [{ product_id: productId, quantity: 1 }],
      });

      assert.equal(response.status, 500);
      const body = await response.json();
      assert.equal(body.error.code, "ORDER_PERSISTENCE_FAILED");
      assert.equal(body.error.message, "No fue posible guardar el pedido.");
      assert.equal(JSON.stringify(body).includes("database write failed"), false);
    });
  } finally {
    productRepository.findByIds = originalFindByIds;
    orderRepository.create = originalCreate;
  }
});

test("order creation hides product lookup failures", async () => {
  const originalFindByIds = productRepository.findByIds;
  productRepository.findByIds = async () => {
    throw new Error("internal database details");
  };

  try {
    await withServer(async (baseUrl) => {
      const response = await createOrderRequest(baseUrl, {
        ...customerDetails,
        items: [{ product_id: productId, quantity: 1 }],
      });

      assert.equal(response.status, 500);
      const body = await response.json();
      assert.equal(body.error.code, "ORDER_PRODUCT_LOOKUP_FAILED");
      assert.equal(
        body.error.message,
        "No fue posible validar los productos del pedido.",
      );
      assert.equal(JSON.stringify(body).includes("internal database details"), false);
    });
  } finally {
    productRepository.findByIds = originalFindByIds;
  }
});

test("authorized administrators can list and retrieve orders", async () => {
  const originalGetAll = orderService.getAll;
  const originalGetById = orderService.getById;
  orderService.getAll = async () =>
    [{ id: "order-1" }] as Awaited<ReturnType<typeof originalGetAll>>;
  orderService.getById = async (id) =>
    ({ id }) as Awaited<ReturnType<typeof originalGetById>>;

  try {
    await withServer(async (baseUrl) => {
      const headers = { authorization: `Bearer ${adminToken()}` };
      const listResponse = await fetch(`${baseUrl}/api/orders`, { headers });
      assert.equal(listResponse.status, 200);
      assert.deepEqual((await listResponse.json()).data, [{ id: "order-1" }]);

      const detailResponse = await fetch(`${baseUrl}/api/orders/order-1`, {
        headers,
      });
      assert.equal(detailResponse.status, 200);
      assert.deepEqual((await detailResponse.json()).data, { id: "order-1" });
    });
  } finally {
    orderService.getAll = originalGetAll;
    orderService.getById = originalGetById;
  }
});

test("admin can update order status with the status-only request contract", async () => {
  const originalUpdateStatus = orderService.updateStatus;
  let received: { id: string; status: string } | undefined;
  orderService.updateStatus = async (id, status) => {
    received = { id, status };
    return { id, status } as Awaited<ReturnType<typeof originalUpdateStatus>>;
  };

  try {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/orders/order-1/status`, {
        method: "PATCH",
        headers: {
          authorization: `Bearer ${adminToken()}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ status: "enviado" }),
      });

      assert.equal(response.status, 200);
      assert.deepEqual(received, { id: "order-1", status: "enviado" });

      const invalidStatus = await fetch(
        `${baseUrl}/api/orders/order-1/status`,
        {
          method: "PATCH",
          headers: {
            authorization: `Bearer ${adminToken()}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({ status: "desconocido" }),
        },
      );
      assert.equal(invalidStatus.status, 400);
    });
  } finally {
    orderService.updateStatus = originalUpdateStatus;
  }
});

test("shipping an order saves the status and the tracking number in one write", async () => {
  const originalFindById = orderRepository.findById;
  const originalUpdate = orderRepository.update;
  const writes: Array<Parameters<typeof orderRepository.update>> = [];
  orderRepository.findById = async (id) =>
    id === "order-1" ? ({ id } as Awaited<ReturnType<typeof originalUpdate>>) : null;
  orderRepository.update = async (id, data) => {
    writes.push([id, data]);
    return { id, ...data } as Awaited<ReturnType<typeof originalUpdate>>;
  };
  const headers = {
    authorization: `Bearer ${adminToken()}`,
    "content-type": "application/json",
  };

  try {
    await withServer(async (baseUrl) => {
      const patch = (path: string, body: unknown, auth = true) =>
        fetch(`${baseUrl}/api/orders/${path}`, {
          method: "PATCH",
          headers: auth ? headers : { "content-type": "application/json" },
          body: JSON.stringify(body),
        });
      const guide = { carrier: "Servientrega", tracking_number: " 2100001 " };

      const shipped = await patch("order-1/status", { status: "enviado", ...guide });
      assert.equal(shipped.status, 200);
      assert.deepEqual(writes, [
        [
          "order-1",
          { status: "enviado", carrier: "Servientrega", tracking_number: "2100001" },
        ],
      ]);

      // null borra una guía anterior; lo omitido no se toca.
      await patch("order-1/status", { status: "enviado", tracking_number: null });
      assert.deepEqual(writes[1], [
        "order-1",
        { status: "enviado", tracking_number: null },
      ]);

      // La guía solo acompaña a un envío.
      assert.equal(
        (await patch("order-1/status", { status: "pagado", ...guide })).status,
        400,
      );

      const notes = await patch("order-1", { admin_notes: "Llamar antes" });
      assert.equal(notes.status, 200);
      assert.deepEqual(writes[2], [
        "order-1",
        { admin_notes: "Llamar antes" },
      ]);
      await patch("order-1", { tracking_number: null });
      assert.deepEqual(writes[3], ["order-1", { tracking_number: null }]);

      assert.equal((await patch("order-1", {})).status, 400);
      assert.equal((await patch("order-1", { total: 1 })).status, 400);
      assert.equal((await patch("order-1", { admin_notes: "x" }, false)).status, 401);
      assert.equal((await patch("otro", { admin_notes: "x" })).status, 404);
      assert.equal(writes.length, 4);
    });
  } finally {
    orderRepository.findById = originalFindById;
    orderRepository.update = originalUpdate;
  }
});

test("order creation charges and signs the current shipping cost", async () => {
  const originalFindByIds = productRepository.findByIds;
  const originalCreate = orderRepository.create;
  const inserted: Array<Parameters<typeof orderRepository.create>[0]> = [];
  productRepository.findByIds = async () =>
    [
      {
        id: productId,
        name: "Espejo",
        price: 100000,
        ...packed,
        stock: 5,
        is_active: true,
        images: [],
      },
    ] as unknown as Awaited<ReturnType<typeof originalFindByIds>>;
  orderRepository.create = async (order) => {
    inserted.push(order);
    return { id: "order-1", ...order } as Awaited<
      ReturnType<typeof originalCreate>
    >;
  };
  const valid = {
    ...customerDetails,
    items: [{ product_id: productId, quantity: 1 }],
  };

  try {
    await withServer(async (baseUrl) => {
      const paid = await (await createOrderRequest(baseUrl, valid)).json();
      assert.equal(
        paid.data.wompi.integritySignature,
        createHash("sha256")
          .update(
            `${paid.data.wompi.reference}12500000COP${process.env.WOMPI_INTEGRITY_KEY}`,
          )
          .digest("hex"),
      );

      shippingCost = 0;
      const free = await createOrderRequest(baseUrl, {
        ...valid,
        expected_shipping_cost: 0,
      });
      assert.equal(free.status, 201);
      assert.equal(inserted[1].total, 100000);

      const expectConflict = async (code: string, body: object) => {
        const response = await createOrderRequest(baseUrl, { ...valid, ...body });
        assert.equal(response.status, 409);
        assert.equal((await response.json()).error.code, code);
      };
      shippingCost = 30000;
      await expectConflict("SHIPPING_COST_CHANGED", {});
      shippingCost = null;
      await expectConflict("SHIPPING_UNAVAILABLE", {});
      await expectConflict("SHIPPING_UNAVAILABLE", {
        shipping_department: "Narnia",
      });

      shippingCost = 25000;
      // El cliente vio otro precio, más bajo o más alto: no se crea el pedido.
      await expectConflict("PRODUCT_PRICE_CHANGED", { expected_subtotal: 80000 });
      await expectConflict("PRODUCT_PRICE_CHANGED", { expected_subtotal: 120000 });
      await expectConflict("STORE_OUTDATED", { expected_subtotal: undefined });

      await expectConflict("DATA_POLICY_CHANGED", {
        data_policy_version: "2020-01-01",
      });

      for (const [field, value] of [
        ["data_policy_version", undefined],
        ["shipping_department", undefined],
        ["shipping_department", ""],
        ["expected_shipping_cost", undefined],
        ["expected_subtotal", -1],
        ["accepts_data_policy", undefined],
        ["accepts_data_policy", false],
      ] as const) {
        const response = await createOrderRequest(baseUrl, {
          ...valid,
          [field]: value,
        });
        assert.equal(response.status, 400, `${field}=${value}`);
        const { error } = await response.json();
        assert.equal(error.details[0].field, field);
      }
      assert.equal(inserted.length, 2);
    });
  } finally {
    shippingCost = 25000;
    productRepository.findByIds = originalFindByIds;
    orderRepository.create = originalCreate;
  }
});

test("the store shows the same data policy version the API requires", () => {
  const source = readFileSync(
    join(__dirname, "../../src/presentation/content/store.ts"),
    "utf8",
  );
  assert.equal(
    source.match(/dataPolicyDate: "([^"]+)"/)?.[1],
    DATA_POLICY_VERSION,
  );
});
