import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { wompiCheckoutPage } from "../../infrastructure/payments/wompiCheckoutPage";
import { services } from "../../main/container";
import type { Product } from "../../domain/catalog";
import Checkout from "./Checkout";
import { renderWithServices } from "../../test/renderWithServices";

const product = {
  id: "p1",
  name: "Espejo Ola",
  slug: "espejo-ola",
  price: 100000,
  images: [],
} as Partial<Product> as Product;

async function fillAndSubmit(response: Response) {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  const openPayment = vi
    .spyOn(wompiCheckoutPage, "open")
    .mockImplementation(() => {});
  services.cart.add(product, 2);
  const { container } = renderWithServices(
    <MemoryRouter>
      <Checkout />
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  const inputs = container.querySelectorAll<HTMLInputElement>("input[required]");
  const values = ["Ana", "ana@example.com", "3005550101", "Calle 10", "Cali"];
  for (const [index, value] of values.entries()) {
    await user.type(inputs[index], value);
  }
  await user.click(screen.getByRole("button", { name: "Ir a pagar" }));
  return { fetchMock, openPayment };
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("Checkout", () => {
  it("muestra el aviso de carrito vacío", () => {
    renderWithServices(
      <MemoryRouter>
        <Checkout />
      </MemoryRouter>,
    );
    expect(screen.getByText("Tu carrito está vacío")).toBeTruthy();
  });

  it("asocia cada campo con su etiqueta", () => {
    services.cart.add(product, 1);
    renderWithServices(
      <MemoryRouter>
        <Checkout />
      </MemoryRouter>,
    );

    for (const name of [
      /Nombre completo/,
      /Correo electrónico/,
      /Teléfono/,
      /Dirección/,
      /Ciudad/,
      /Departamento/,
      /Notas de envío/,
    ]) {
      expect(screen.getByLabelText(name)).toBeTruthy();
    }
  });

  it("envía solo ids y cantidades y abre el pago sin vaciar el carrito", async () => {
    const wompi = { reference: "IM-1" };
    const { fetchMock, openPayment } = await fillAndSubmit(
      Response.json({ success: true, data: { wompi } }, { status: 201 }),
    );

    await vi.waitFor(() => expect(openPayment).toHaveBeenCalledOnce());
    expect(openPayment.mock.calls[0][0]).toEqual(wompi);
    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(body.items).toEqual([{ product_id: "p1", quantity: 2 }]);
    expect(services.cart.items()).toHaveLength(1);
  });

  it("muestra el error de la API y conserva el carrito", async () => {
    await fillAndSubmit(
      Response.json(
        { error: { message: "Stock insuficiente para Espejo Ola." } },
        { status: 409 },
      ),
    );

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Stock insuficiente para Espejo Ola.",
    );
    expect(services.cart.items()).toHaveLength(1);
  });
});
