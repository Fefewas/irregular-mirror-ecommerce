import { onlineManager } from "@tanstack/react-query";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { wompiCheckoutPage } from "../../infrastructure/payments/wompiCheckoutPage";
import { services } from "../../main/container";
import type { Product } from "../../domain/catalog";
import { buildPolicies, visiblePolicies } from "../content/policies";
import { store } from "../content/store";
import Checkout from "./Checkout";
import { renderWithServices } from "../../test/renderWithServices";

vi.mock("../content/policies", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../content/policies")>();
  return { ...actual, visiblePolicies: vi.fn(actual.visiblePolicies) };
});

const product = {
  id: "p1",
  name: "Espejo Ola",
  slug: "espejo-ola",
  price: 100000,
  images: [],
} as Partial<Product> as Product;

let rates: { department: string; zone: string | null }[];
/** Responde a cada cotización de envío. */
let quote: (department: string) => Response;
const quoted = (cost: number) => Response.json({ success: true, data: { cost } });
let catalog: Product[];

/** Los destinos y el catálogo se leen en cada consulta; `order` responde al crear el pedido. */
function stubApi(order?: () => Response, { catalogFails = false } = {}) {
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    if (String(input).endsWith("/shipping-quote")) {
      return quote(JSON.parse(String(init?.body)).department);
    }
    if (String(input).includes("/products")) {
      return catalogFails
        ? Response.json({}, { status: 500 })
        : Response.json({ success: true, data: catalog });
    }
    return String(input).endsWith("/shipping-rates") || !order
      ? Response.json({ success: true, data: rates })
      : order();
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderCheckout() {
  return renderWithServices(
    <MemoryRouter>
      <Checkout />
    </MemoryRouter>,
  );
}

/** Pedidos enviados a la API, sin contar las cotizaciones. */
const orderRequests = (fetchMock: ReturnType<typeof stubApi>) =>
  fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/orders"));

const payButton = () =>
  screen.getByRole<HTMLButtonElement>("button", { name: "Ir a pagar" });

async function chooseDepartment(name: string) {
  const user = userEvent.setup();
  const select = screen.getByRole("combobox", { name: /Departamento/ });
  await vi.waitFor(() => expect(select.hasAttribute("disabled")).toBe(false));
  await user.click(select);
  await user.click(await screen.findByRole("option", { name }));
}

async function fillAndSubmit(
  order: () => Response,
  options?: { catalogFails: boolean },
) {
  const fetchMock = stubApi(order, options);
  const openPayment = vi
    .spyOn(wompiCheckoutPage, "open")
    .mockImplementation(() => {});
  services.cart.add(product, 2);
  const { container } = renderCheckout();
  const user = userEvent.setup();
  const inputs = container.querySelectorAll<HTMLInputElement>("input[required]");
  const values = ["Ana", "ana@example.com", "3005550101", "Calle 10", "Cali"];
  for (const [index, value] of values.entries()) {
    await user.type(inputs[index], value);
  }
  await chooseDepartment("Antioquia");
  await user.click(screen.getByRole("checkbox", { name: /Autorizo/ }));
  await vi.waitFor(() => expect(payButton().disabled).toBe(false));
  await user.click(payButton());
  return { fetchMock, openPayment };
}

beforeEach(() => {
  catalog = [product];
  rates = [
    { department: "Antioquia", zone: "nacional" },
    { department: "Caldas", zone: "nacional" },
    { department: "Vaupés", zone: null },
  ];
  quote = (department) => quoted(department === "Caldas" ? 0 : 25000);
  // Radix Select usa APIs que jsdom no implementa.
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.scrollIntoView = () => {};
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  stubApi();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.mocked(visiblePolicies).mockReset(); // vuelve a la función real
  onlineManager.setOnline(true);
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
      () =>
        Response.json({ success: true, data: { wompi } }, { status: 201 }),
    );

    await vi.waitFor(() => expect(openPayment).toHaveBeenCalledOnce());
    expect(openPayment.mock.calls[0][0]).toEqual(wompi);
    const [request] = orderRequests(fetchMock);
    const body = JSON.parse(String(request[1]?.body));
    expect(body).toMatchObject({
      shipping_department: "Antioquia",
      expected_shipping_cost: 25000,
      expected_subtotal: 200000,
      accepts_data_policy: true,
      data_policy_version: store.dataPolicyDate,
    });
    expect(body.items).toEqual([{ product_id: "p1", quantity: 2 }]);
    expect(services.cart.items()).toHaveLength(1);
  });

  it("muestra el error de la API y conserva el carrito", async () => {
    await fillAndSubmit(() =>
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

  it("suma el envío del departamento y solo entonces deja pagar", async () => {
    services.cart.add(product, 1);
    renderCheckout();
    expect(await screen.findByText(/Elige el departamento/)).toBeTruthy();
    expect(payButton().disabled).toBe(true);
    expect(screen.getByText("Total sin envío")).toBeTruthy();

    await chooseDepartment("Antioquia");
    expect(await screen.findByText(/125\.000/)).toBeTruthy();
    expect(payButton().disabled).toBe(false);

    await chooseDepartment("Caldas");
    expect(await screen.findByText("Gratis")).toBeTruthy();
  });

  it("no crea el pedido sin autorizar el uso de datos", async () => {
    services.cart.add(product, 1);
    const fetchMock = stubApi();
    renderCheckout();
    await chooseDepartment("Antioquia");
    const consent = screen.getByRole<HTMLInputElement>("checkbox");
    expect(consent.checked).toBe(false);
    expect(consent.required).toBe(true);

    await vi.waitFor(() => expect(payButton().disabled).toBe(false));
    await userEvent.click(payButton());
    expect(orderRequests(fetchMock)).toHaveLength(0);
  });

  it("bloquea el pago si la política de datos no está publicada", async () => {
    // Datos propios de la prueba: no depende de si store.ts está completo.
    const incomplete = buildPolicies({ ...store, legalName: null });
    const published = visiblePolicies(incomplete, false);
    vi.mocked(visiblePolicies).mockReturnValue(published);
    services.cart.add(product, 1);
    renderCheckout();
    await chooseDepartment("Antioquia");

    expect(screen.getByText(/no podemos recibir pedidos/)).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(payButton().disabled).toBe(true);
  });

  it("no ofrece los departamentos sin cobertura", async () => {
    rates = [{ department: "Vaupés", zone: null }];
    services.cart.add(product, 1);
    renderCheckout();
    expect(
      await screen.findByText("Por ahora no hay envíos disponibles."),
    ).toBeTruthy();
    expect(payButton().disabled).toBe(true);
  });

  it("si no cargan los destinos bloquea el pago y permite reintentar", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({}, { status: 500 })),
    );
    services.cart.add(product, 1);
    renderCheckout();
    const retry = await screen.findByRole("button", { name: "Volver a cargar" });
    expect(payButton().disabled).toBe(true);

    stubApi();
    await userEvent.click(retry);
    expect(await screen.findByText(/Elige el departamento/)).toBeTruthy();
  });

  it("sin conexión lo dice, en vez de negar los envíos, y se recupera", async () => {
    onlineManager.setOnline(false);
    services.cart.add(product, 1);
    renderCheckout();
    expect(await screen.findByText(/Sin conexión/)).toBeTruthy();
    expect(screen.queryByText(/no hay envíos/)).toBeNull();
    expect(payButton().disabled).toBe(true);

    onlineManager.setOnline(true);
    expect(await screen.findByText(/Elige el departamento/)).toBeTruthy();
  });

  it("cotiza con el departamento y las cantidades del carrito", async () => {
    const fetchMock = stubApi();
    services.cart.add(product, 3);
    renderCheckout();
    await chooseDepartment("Antioquia");
    await screen.findByText(/325\.000/);

    const [, init] = fetchMock.mock.calls.find(([url]) =>
      String(url).endsWith("/shipping-quote"),
    )!;
    expect(JSON.parse(String(init?.body))).toEqual({
      department: "Antioquia",
      items: [{ product_id: "p1", quantity: 3 }],
    });
  });

  it("no deja pagar mientras calcula el envío", async () => {
    let answer: (response: Response) => void = () => {};
    const pending = new Promise<Response>((resolve) => (answer = resolve));
    const fetchMock = stubApi();
    const respond = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation((input, init) =>
      String(input).endsWith("/shipping-quote") ? pending : respond(input, init),
    );
    services.cart.add(product, 1);
    renderCheckout();
    await chooseDepartment("Antioquia");
    expect(screen.getByText("Calculando el envío…")).toBeTruthy();
    expect(payButton().disabled).toBe(true);

    answer(quoted(25000));
    await vi.waitFor(() => expect(payButton().disabled).toBe(false));
  });

  it("si no se puede calcular el envío dice por qué y permite reintentar", async () => {
    quote = () =>
      Response.json(
        { error: { message: "No podemos calcular en línea el envío de Espejo Ola." } },
        { status: 409 },
      );
    services.cart.add(product, 1);
    renderCheckout();
    await chooseDepartment("Antioquia");
    expect(await screen.findByText(/No podemos calcular en línea/)).toBeTruthy();
    expect(screen.getByRole("link", { name: store.email })).toBeTruthy();
    expect(payButton().disabled).toBe(true);

    quote = () => quoted(25000);
    await userEvent.click(
      screen.getByRole("button", { name: "Volver a calcular el envío" }),
    );
    await vi.waitFor(() => expect(payButton().disabled).toBe(false));
  });

  it("libera el botón de pago si se cae la conexión", async () => {
    await fillAndSubmit(() => {
      onlineManager.setOnline(false);
      throw new TypeError("Failed to fetch");
    });

    expect(await screen.findByRole("alert")).toBeTruthy();
    await vi.waitFor(() => expect(payButton().disabled).toBe(false));
  });

  it("si el envío cambió muestra el nuevo total antes de reintentar", async () => {
    await fillAndSubmit(() => {
      quote = () => quoted(40000);
      return Response.json(
        { error: { message: "El costo de envío cambió." } },
        { status: 409 },
      );
    });
    expect((await screen.findByRole("alert")).textContent).toMatch(/cambió/);
    expect(await screen.findByText(/240\.000/)).toBeTruthy();
  });

  it("si un precio cambió muestra el nuevo total y lo envía al reintentar", async () => {
    const { fetchMock, openPayment } = await fillAndSubmit(() => {
      catalog = [{ ...product, price: 120000 }];
      return Response.json(
        { error: { message: "El precio de tu pedido cambió." } },
        { status: 409 },
      );
    });
    expect((await screen.findByRole("alert")).textContent).toMatch(/precio/);
    expect(await screen.findByText(/265\.000/)).toBeTruthy();
    expect(openPayment).not.toHaveBeenCalled();

    await userEvent.click(payButton());
    const posts = () => orderRequests(fetchMock);
    await vi.waitFor(() => expect(posts()).toHaveLength(2));
    expect(JSON.parse(String(posts()[1][1]?.body)).expected_subtotal).toBe(240000);
  });

  it("avisa que cambió el precio aunque el pago fallara por otra causa", async () => {
    await fillAndSubmit(() => {
      catalog = [{ ...product, price: 120000 }];
      return Response.json(
        { error: { message: "Error interno del servidor" } },
        { status: 500 },
      );
    });
    expect(await screen.findByText(/Actualizamos los precios/)).toBeTruthy();
    expect(screen.getByText(/265\.000/)).toBeTruthy();
  });

  it("no habla de precios si el pago falló y ninguno cambió", async () => {
    const { fetchMock } = await fillAndSubmit(() =>
      Response.json({ error: { message: "Error interno" } }, { status: 500 }),
    );
    await screen.findByRole("alert");
    await vi.waitFor(() =>
      expect(
        fetchMock.mock.calls.some(([url]) => String(url).includes("/products")),
      ).toBe(true),
    );
    expect(screen.queryByText(/los precios/)).toBeNull();
  });

  it("si no puede actualizar los precios lo dice y permite reintentar", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { fetchMock } = await fillAndSubmit(
      () =>
        Response.json(
          { error: { message: "El precio de tu pedido cambió." } },
          { status: 409 },
        ),
      { catalogFails: true },
    );
    const retry = await screen.findByRole("button", { name: "Actualizar precios" });
    expect(screen.getByText(/podría no estar al día/)).toBeTruthy();

    fetchMock.mockImplementation(async () =>
      Response.json({ success: true, data: [{ ...product, price: 120000 }] }),
    );
    await userEvent.click(retry);
    expect(await screen.findByText(/265\.000/)).toBeTruthy();
    expect(screen.getByText(/Actualizamos los precios/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Actualizar precios" })).toBeNull();
  });
});
