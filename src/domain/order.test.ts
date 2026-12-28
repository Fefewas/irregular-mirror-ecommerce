import { describe, expect, it } from "vitest";
import { summarizeOrders, type Order, type OrderStatus } from "./order";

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
    ).toEqual({ toShip: 2, unpaid: 1, monthlySales: 123 });
  });
});
