import { describe, expect, it } from "vitest";
import {
  filterOrders,
  nextStep,
  ORDER_STATUSES,
  summarizeOrders,
  topProducts,
  type Order,
  type OrderStatus,
} from "./order";
import { ordersToCsv } from "./orderCsv";
import { toWhatsAppNumber } from "./phone";

const order = (status: OrderStatus, total: number, created: Date) =>
  ({ status, total, created_at: created.toISOString() }) as Order;

describe("summarizeOrders", () => {
  const now = new Date(2026, 11, 15);
  const thisMonth = new Date(2026, 11, 1, 0, 30);
  const lastMonth = new Date(2026, 10, 30, 23, 30);

  it("cuenta por enviar y sin pagar, y suma solo ventas confirmadas del mes", () => {
    expect(
      summarizeOrders(
        [
          order("pagado", 100, thisMonth),
          order("enviado", 20, thisMonth),
          order("entregado", 3, thisMonth),
          order("pendiente", 1000, thisMonth),
          order("cancelado", 5000, thisMonth),
          order("pagado", 70000, lastMonth),
        ],
        now,
      ),
    ).toEqual({
      toShip: 2,
      shortage: 0,
      unpaid: 1,
      monthlySales: 123,
      previousMonthSales: 70000,
    });
  });

  it("en enero compara con diciembre del año anterior", () => {
    const { monthlySales, previousMonthSales } = summarizeOrders(
      [
        order("pagado", 5, new Date(2027, 0, 1)),
        order("pagado", 7, new Date(2026, 11, 31, 23, 59)),
        order("pagado", 90, new Date(2027, 11, 31)),
      ],
      new Date(2027, 0, 31),
    );
    expect([monthlySales, previousMonthSales]).toEqual([5, 7]);
  });

  it("el faltante solo cuenta mientras esté por enviar", () => {
    const short = (status: OrderStatus) => ({
      ...order(status, 1, thisMonth),
      stock_shortage: true,
    });
    expect(
      summarizeOrders([short("pagado"), short("enviado")], now).shortage,
    ).toBe(1);
  });
});

const sample = {
  ...order("pagado", 1500.5, new Date(2026, 11, 10, 23, 30)),
  order_number: "IM-1",
  customer_name: "Ana",
  customer_email: "ana@example.com",
  customer_phone: "+57 300 555 0101",
  tracking_number: "2100001",
  items: [
    { product_id: "a", product_name: "Ola", quantity: 2, price: 1, image_url: null },
    { product_id: "b", product_name: "Luna", quantity: 3, price: 1, image_url: null },
  ],
} as Order;

it("propone un paso por estado y ninguno al terminar", () => {
  expect(ORDER_STATUSES.map(nextStep)).toEqual([
    "confirm-payment",
    "ship",
    "deliver",
    null,
    null,
  ]);
});

describe("filterOrders", () => {
  const all = { search: "", from: "", to: "", onlyShortage: false };
  it.each([
    [{}, 1],
    [{ search: "300 555" }, 1],
    [{ search: "3005550101" }, 1],
    [{ search: "2100001" }, 1],
    [{ search: "ANA@" }, 1],
    [{ search: "otro" }, 0],
    [{ from: "2026-12-10", to: "2026-12-10" }, 1],
    [{ from: "2026-12-11" }, 0],
    [{ to: "2026-12-09" }, 0],
    [{ onlyShortage: true }, 0],
    [{ search: "ana", from: "2026-12-11" }, 0],
  ])("con %j encuentra %i", (filter, count) => {
    expect(filterOrders([sample], { ...all, ...filter })).toHaveLength(count);
  });
});

it("ordena los más vendidos y excluye lo cancelado y lo antiguo", () => {
  const old = { ...sample, created_at: new Date(2026, 1, 1).toISOString() };
  expect(
    topProducts(
      [sample, sample, { ...sample, status: "cancelado" }, old],
      new Date(2026, 11, 1),
      1,
    ),
  ).toEqual([{ id: "b", name: "Luna", units: 6 }]);
});

it.each([
  ["300 555 0101", "573005550101"],
  ["+57 300-555-0101", "573005550101"],
  ["573005550101", "573005550101"],
  ["+1 (202) 555-0101", "12025550101"],
  ["6015550101", null],
  ["+57 601 555 0101", null],
  ["123", null],
])("lleva el teléfono %s a WhatsApp como %s", (phone, expected) => {
  expect(toWhatsAppNumber(phone)).toBe(expected);
});

it("exporta un CSV que Excel lee en español y no ejecuta", () => {
  const csv = ordersToCsv([
    { ...sample, customer_name: '=HYPERLINK("x";"y")', shipping_city: "Cali; Valle" },
  ]);
  const [header, row] = csv.split("\r\n");
  expect(header.startsWith("\uFEFFPedido;Fecha;")).toBe(true);
  expect(row).toContain('"\'=HYPERLINK(""x"";""y"")"');
  expect(row).toContain('"Cali; Valle"');
  expect(row).toContain(";2026-12-10;");
  expect(row).toContain(";1500,5;");
  expect(row).toContain(";57 300 555 0101;");
});
