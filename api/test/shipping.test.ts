import assert = require("node:assert/strict");
import { once } from "node:events";
import { test } from "node:test";
import {
  quoteShipping,
  type ShippableProduct,
  type ShippingSettings,
  type ShippingZoneRow,
} from "../src/domain/shipping";

process.env.SUPABASE_URL = "https://example.invalid";
process.env.SUPABASE_SECRET_KEY = "test-only-key";
process.env.JWT_SECRET = "test-only-secret";
process.env.JWT_EXPIRES_IN = "1h";
process.env.ADMIN_USERNAME = "test-admin";
process.env.ADMIN_PASSWORD = "test-password";

const jwt = require("jsonwebtoken");
const app: typeof import("../src/app") = require("../dist/app");
const {
  shippingRepository,
  productRepository,
}: typeof import("../src/main/container") = require("../dist/main/container");

// Los mismos valores que carga 20261231_shipping_formula.sql.
const settings: ShippingSettings = {
  light_max_kg: 6,
  light_factor: 222,
  heavy_factor: 400,
  insurance_pct: 1,
  light_insurance_min: 800,
  heavy_insurance_min: 7000,
  packing_cost: 0,
  margin_pct: 0,
  rounding: 1000,
  max_side_cm: 250,
  max_weight_kg: 150,
};
const zone = (
  name: ShippingZoneRow["zone"],
  first_kg: number,
  extra_kg: number,
  heavy_min: number | null,
  heavy_per_kg: number | null,
): ShippingZoneRow => ({ zone: name, first_kg, extra_kg, heavy_min, heavy_per_kg });
const urbano = zone("urbano", 7800, 3600, 21000, 700);
const zonal = zone("zonal", 11500, 4400, 28500, 950);
const nacional = zone("nacional", 17550, 4850, 39000, 1300);
const especial = zone("especial", 34500, 12000, null, null);

const box = (
  length: number | null,
  width: number,
  height: number,
  weight: number,
  price = 500000,
): ShippableProduct => ({
  name: "Espejo",
  price,
  package_length_cm: length,
  package_width_cm: width,
  package_height_cm: height,
  package_weight_kg: weight,
});
const small = box(50, 50, 10, 3);
const medium = box(90, 70, 12, 10);
const large = box(190, 90, 12, 30);

const quote = (
  product: ShippableProduct,
  to = nacional,
  changes: Partial<ShippingSettings> = {},
  quantity = 1,
) => quoteShipping([{ product, quantity }], to, { ...settings, ...changes });

test("quotes the agreed examples for each route", () => {
  assert.deepEqual([urbano, zonal, nacional].map((z) => quote(small, z)), [
    31000, 39000, 47000,
  ]);
  assert.deepEqual([urbano, zonal, nacional].map((z) => quote(medium, z)), [
    29000, 37000, 48000,
  ]);
  assert.deepEqual([urbano, zonal, nacional].map((z) => quote(large, z)), [
    66000, 86000, 115000,
  ]);
});

test("switches tariff right above the light limit", () => {
  const exact = { rounding: 1 };
  // 6 kg: 17.550 + 5 × 4.850 + 800. 6,1 kg cobra 7: flete mínimo + 7.000.
  assert.equal(quote(box(10, 10, 10, 6, 80000), nacional, exact), 42600);
  assert.equal(quote(box(10, 10, 10, 6.1, 80000), nacional, exact), 46000);
});

test("does not add a kilo because of floating point residue", () => {
  // 0,1 m³ × 30 kg/m³ = 3 kg exactos.
  const product = box(100, 100, 10, 1, 0);
  assert.equal(
    quote(product, nacional, { light_factor: 30, rounding: 1 }),
    17550 + 2 * 4850 + 800,
  );
});

test("insures the declared value above the minimum", () => {
  const exact = { rounding: 1 };
  assert.equal(quote(medium, nacional, exact), 40300 + 7000);
  assert.equal(
    quote({ ...medium, price: 2_000_000 }, nacional, exact),
    40300 + 20000,
  );
});

test("charges one box per unit and rounds only the total", () => {
  assert.equal(quote(small, nacional, {}, 3), 141000); // 46.800 × 3 = 140.400
  assert.equal(
    quoteShipping(
      [
        { product: small, quantity: 1 },
        { product: medium, quantity: 1 },
      ],
      nacional,
      settings,
    ),
    95000, // 46.800 + 47.300 = 94.100
  );
});

test("applies packing and margin, down to free shipping", () => {
  const exact = { rounding: 1 };
  assert.equal(quote(small, nacional, { ...exact, packing_cost: 10000 }), 56800);
  assert.equal(quote(small, nacional, { ...exact, margin_pct: 10 }), 51480);
  assert.equal(quote(small, nacional, { margin_pct: -100 }), 0);
});

test("refuses boxes it cannot price", () => {
  const code = (expected: string) => (error: { code?: string }) =>
    error.code === expected;
  assert.throws(() => quote(box(null, 50, 10, 3)), code("PACKAGE_DATA_MISSING"));
  assert.throws(() => quote(box(251, 50, 10, 3)), code("PACKAGE_TOO_LARGE"));
  assert.throws(() => quote(box(50, 50, 10, 151)), code("PACKAGE_TOO_LARGE"));
  assert.throws(() => quote(medium, especial), code("PACKAGE_TOO_LARGE"));
  assert.equal(quote(small, especial), 100000); // 94.500 + 5.000
});

async function withServer(callback: (baseUrl: string) => Promise<void>) {
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  try {
    await callback(`http://127.0.0.1:${address.port}/api`);
  } finally {
    server.close();
  }
}

const token = jwt.sign(
  { username: "test-admin", role: "admin" },
  process.env.JWT_SECRET,
  { algorithm: "HS256", expiresIn: "1h" },
);
const send = (method: string, url: string, body: object) =>
  fetch(url, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });

test("POST /shipping-quote prices the cart without a session", async () => {
  const productId = "60d2a52b-8848-4a7f-bddd-7eb2bb99a124";
  const stored = { ...small, id: productId, stock: 5, is_active: true };
  productRepository.findByIds = async (ids) =>
    (ids.includes(productId) ? [stored] : []) as unknown as Awaited<
      ReturnType<typeof productRepository.findByIds>
    >;
  shippingRepository.findByDepartment = async (department) => ({
    department,
    zone: department === "Antioquia" ? "nacional" : null,
    updated_at: "",
  });
  shippingRepository.findZones = async () => [nacional];
  shippingRepository.findSettings = async () => settings;

  await withServer(async (baseUrl) => {
    const post = (body: object) =>
      fetch(`${baseUrl}/shipping-quote`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
    const items = [
      { product_id: productId, quantity: 1 },
      { product_id: productId, quantity: 2 },
    ];
    const ok = await post({ department: "Antioquia", items });
    assert.equal(ok.status, 200);
    assert.deepEqual((await ok.json()).data, { cost: 141000 });

    const uncovered = await post({ department: "Vaupés", items });
    assert.equal(uncovered.status, 409);
    assert.equal((await uncovered.json()).error.code, "SHIPPING_UNAVAILABLE");

    const unknown = await post({
      department: "Antioquia",
      items: [{ product_id: "60d2a52b-8848-4a7f-bddd-7eb2bb99a125", quantity: 1 }],
    });
    assert.equal(unknown.status, 404);

    for (const body of [
      { items },
      { department: "Antioquia", items: [] },
      { department: "Antioquia", items: [{ product_id: "x", quantity: 1 }] },
      { department: "Antioquia", items: [{ product_id: productId, quantity: 0 }] },
    ]) {
      assert.equal((await post(body)).status, 400);
    }
  });
});

test("department routes are public to read and validated when edited", async () => {
  const saved: Array<[string, string | null]> = [];
  shippingRepository.findAll = async () => [
    { department: "Cundinamarca", zone: "zonal", updated_at: "" },
    { department: "Córdoba", zone: null, updated_at: "" },
  ];
  shippingRepository.updateDepartmentZone = async (department, name) => {
    if (department !== "Bogotá D.C.") return null;
    saved.push([department, name]);
    return { department, zone: name, updated_at: "" };
  };

  await withServer(async (baseUrl) => {
    const list = await fetch(`${baseUrl}/shipping-rates`);
    assert.deepEqual(
      (await list.json()).data.map((r: { department: string }) => r.department),
      ["Córdoba", "Cundinamarca"],
    );

    const put = (department: string, body: object) =>
      send(
        "PUT",
        `${baseUrl}/shipping-rates/${encodeURIComponent(department)}`,
        body,
      );
    assert.equal((await put("Bogotá D.C.", { zone: "urbano" })).status, 200);
    assert.equal((await put("Bogotá D.C.", { zone: null })).status, 200);
    assert.equal((await put("Narnia", { zone: "urbano" })).status, 404);
    for (const department of ["\0", " ", "Cauca\n", "<b>", "a".repeat(101)]) {
      const response = await put(department, { zone: "urbano" });
      assert.equal(response.status, 400, JSON.stringify(department));
      const { error } = await response.json();
      assert.equal(error.code, "VALIDATION_ERROR");
      assert.equal(error.details[0].field, "department");
    }
    for (const body of [{}, { zone: "" }, { zone: "lunar" }, { cost: 1 }]) {
      assert.equal((await put("Bogotá D.C.", body)).status, 400);
    }
    assert.deepEqual(saved, [
      ["Bogotá D.C.", "urbano"],
      ["Bogotá D.C.", null],
    ]);
  });
});

test("an admin reads and edits tariffs and settings", async () => {
  shippingRepository.findZones = async () => [urbano];
  shippingRepository.findSettings = async () => settings;
  shippingRepository.updateZone = async (name, data) => ({ zone: name, ...data });
  shippingRepository.updateSettings = async (data) => data;
  const { zone: _zone, ...tariff } = urbano;

  await withServer(async (baseUrl) => {
    const url = `${baseUrl}/shipping-settings`;
    const read = await fetch(url, {
      headers: { authorization: `Bearer ${token}` },
    });
    assert.deepEqual((await read.json()).data, { zones: [urbano], settings });

    const zoneUrl = `${url}/zones/urbano`;
    assert.equal((await send("PUT", zoneUrl, tariff)).status, 200);
    const noHeavy = { ...tariff, heavy_min: null, heavy_per_kg: null };
    assert.equal((await send("PUT", zoneUrl, noHeavy)).status, 200);
    for (const body of [
      { ...tariff, heavy_min: null },
      { ...tariff, heavy_per_kg: null },
      { ...tariff, first_kg: -1 },
      { ...tariff, extra_kg: undefined },
    ]) {
      assert.equal((await send("PUT", zoneUrl, body)).status, 400);
    }
    const lunar = await send("PUT", `${url}/zones/lunar`, tariff);
    assert.equal(lunar.status, 400);

    assert.equal((await send("PUT", url, settings)).status, 200);
    for (const change of [
      { margin_pct: -101 },
      { rounding: 0 },
      { light_factor: 0 },
      { packing_cost: undefined },
    ]) {
      const response = await send("PUT", url, { ...settings, ...change });
      assert.equal(response.status, 400, JSON.stringify(change));
    }
  });
});
