import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Product } from "../../domain/catalog";
import { services } from "../../main/container";
import { renderWithServices } from "../../test/renderWithServices";
import PaymentResult from "./PaymentResult";

const product = {
  id: "p1",
  name: "Espejo Ola",
  price: 100000,
  images: [],
} as Partial<Product> as Product;

function open(status: string) {
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        success: true,
        data: { reference: "IM-1", status },
      }),
    ),
  );
  services.cart.add(product, 1);
  renderWithServices(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/pago/resultado?id=1-2-3"]}>
        <PaymentResult />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("Resultado del pago", () => {
  it("vacía el carrito si el pago fue aprobado", async () => {
    open("APPROVED");
    expect(await screen.findByText("¡Pago aprobado!")).toBeTruthy();
    expect(services.cart.items()).toEqual([]);
  });

  it.each([
    ["DECLINED", "El pago no se completó"],
    ["PENDING", "Tu pago está en proceso"],
  ])("conserva el carrito con estado %s", async (status, title) => {
    open(status);
    expect(await screen.findByText(title)).toBeTruthy();
    expect(services.cart.items()).toHaveLength(1);
  });
});
