import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { setAdminToken } from "../infrastructure/storage/session";
import { fakeToken } from "../test/fakeToken";
import type { CatalogProduct } from "../domain/catalog";
import type { Order } from "../domain/order";

const product: CatalogProduct = {
  id: "p1",
  name: "Espejo Ola",
  slug: "espejo-ola",
  description: null,
  short_description: null,
  price: 100000,
  compare_at_price: null,
  category_id: null,
  categories: null,
  images: [],
  shape: null,
  dimensions: null,
  material: null,
  weight: null,
  package_length_cm: null,
  package_width_cm: null,
  package_height_cm: null,
  package_weight_kg: null,
  stock: 3,
  is_featured: true,
  is_active: true,
  is_deleted: false,
  created_at: "2026-12-01T00:00:00.000Z",
};

const rate = { department: "Antioquia", zone: null, updated_at: "" };

const order: Order = {
  id: "o1",
  order_number: "IM-1",
  status: "pendiente",
  payment_status: "pending",
  payment_reference: null,
  customer_name: "Ana",
  customer_email: "ana@example.com",
  customer_phone: "3005550101",
  shipping_address: "Calle 10",
  shipping_city: "Cali",
  shipping_department: null,
  shipping_notes: null,
  items: [],
  subtotal: 100000,
  shipping_cost: 0,
  total: 100000,
  created_at: "2026-12-01T00:00:00.000Z",
};

// Las rutas son diferidas: se compilan antes, para que esa espera no cuente
// en el tiempo de la primera prueba que visita cada página.
beforeAll(async () => {
  const pages = import.meta.glob([
    "../presentation/pages/**/*.tsx",
    "!**/*.test.tsx",
  ]);
  await Promise.all(Object.values(pages).map((load) => load()));
}, 30_000);

function productResponse(slug: string) {
  if (slug === product.slug) {
    return Response.json({ success: true, data: product });
  }
  return Response.json(
    { success: false, error: { message: "Producto no encontrado." } },
    { status: slug === "falla" ? 500 : 404 },
  );
}

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  // Radix Switch y Select lo necesitan y jsdom no lo implementa.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const slug = url.match(/\/products\/([^/?]+)$/)?.[1];
      if (slug && !init?.method) return productResponse(slug);
      const data = url.includes("/orders")
        ? [order]
        : url.includes("/categories")
          ? []
          : url.includes("/shipping-rates")
            ? [rate]
            : url.includes("/shipping-settings")
              ? { zones: [], settings: {} }
            : [product];
      return Response.json({ success: true, data });
    }),
  );
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function open(path: string, queries: { retry?: boolean } = {}) {
  window.history.pushState({}, "", path);
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries } })}
    >
      <App />
    </QueryClientProvider>,
  );
}

describe("rutas de la aplicación", () => {
  it.each([
    ["/", "Piezas selectas"],
    ["/catalogo", "Espejo Ola"],
    ["/producto/espejo-ola", "Agregar al Carrito"],
    ["/nosotros", "Nuestra Historia"],
    ["/politicas/envios", "Todavía no hay destinos"],
    ["/politicas/no-existe", "Página no encontrada"],
    ["/checkout", "Tu carrito está vacío"],
    ["/no-existe", "Página no encontrada"],
    ["/admin", "Iniciar sesión|Welcome back"],
  ])("renderiza %s", async (path, text) => {
    open(path);
    expect((await screen.findAllByText(new RegExp(text))).length).toBeGreaterThan(0);
  });

  it.each([
    ["/admin", "Atención requerida"],
    ["/admin/productos", "Espejo Ola"],
    ["/admin/categorias", "Espejo Ola"],
    ["/admin/pedidos", "IM-1"],
    ["/admin/envios", "Antioquia"],
  ])("renderiza %s con sesión de administrador", async (path, text) => {
    setAdminToken(fakeToken(3600));
    open(path);
    expect(await screen.findByText(text)).toBeTruthy();
  });
});

describe("resumen del panel", () => {
  it("muestra los pedidos recientes y cuántos hay por enviar", async () => {
    vi.mocked(fetch).mockImplementation(async (input) =>
      Response.json({
        success: true,
        data: String(input).includes("/orders")
          ? [{ ...order, status: "pagado" }]
          : [],
      }),
    );
    setAdminToken(fakeToken(3600));
    open("/admin");

    expect(await screen.findByText("IM-1")).toBeTruthy();
    const card = screen.getByRole("link", { name: /Por enviar/ });
    expect(within(card).getByText("1")).toBeTruthy();
    expect(card.getAttribute("href")).toBe("/admin/pedidos?estado=pagado");
  });

  it("dice qué falta para vender y lleva a resolverlo", async () => {
    setAdminToken(fakeToken(3600));
    open("/admin");

    expect(await screen.findByText(/1 departamento sin trayecto/)).toBeTruthy();
    const link = await screen.findByRole("link", { name: "Completar medidas" });
    expect(link.getAttribute("href")).toBe("/admin/productos?ver=sin-medidas");
  });

  it("si falla el catálogo no dice que el inventario está bien", async () => {
    vi.mocked(fetch).mockImplementation(async (input) =>
      String(input).includes("/products")
        ? Response.json({ success: false }, { status: 500 })
        : Response.json({ success: true, data: [] }),
    );
    setAdminToken(fakeToken(3600));
    open("/admin", { retry: false });

    expect(await screen.findByText(/No se pudo cargar el catálogo/)).toBeTruthy();
    expect(screen.queryByText(/saludable/)).toBeNull();
    const card = screen.getByRole("link", { name: /Agotados/ });
    expect(within(card).getByText("—")).toBeTruthy();
  });

  it("«Nuevo producto» abre el formulario", async () => {
    setAdminToken(fakeToken(3600));
    open("/admin");
    await userEvent.click(await screen.findByRole("link", { name: "Nuevo producto" }));

    expect(await screen.findByRole("dialog", { name: "Nuevo producto" })).toBeTruthy();
  });
});

describe("categorías dentro de productos", () => {
  const category = { id: "c1", name: "Redondos", slug: "redondos" };
  let categories: (typeof category)[];
  let saveStatus: number;

  beforeEach(() => {
    categories = [category];
    saveStatus = 200;
    vi.mocked(fetch).mockImplementation(async (input, init) => {
      const url = String(input);
      if (!url.includes("/categories")) {
        return Response.json({
          success: true,
          data: [{ ...product, category_id: "c1" }],
        });
      }
      if (init?.method === "POST" && saveStatus !== 200) {
        return Response.json(
          { success: false, error: { message: "Ya existe ese slug." } },
          { status: saveStatus },
        );
      }
      if (init?.method === "POST") {
        categories = [...categories, { ...JSON.parse(String(init.body)), id: "c2" }];
      }
      if (init?.method === "PATCH") {
        categories = [];
        return new Response(null, { status: 204 });
      }
      return Response.json({ success: true, data: categories });
    });
    setAdminToken(fakeToken(3600));
  });

  async function openCategories() {
    open("/admin/productos", { retry: false });
    await screen.findByText("Espejo Ola");
    await userEvent.click(screen.getByRole("button", { name: "Categorías" }));
    return screen.findByRole("dialog", { name: "Categorías" });
  }

  async function create(name: string) {
    await userEvent.click(screen.getByRole("button", { name: "Nueva categoría" }));
    const form = await screen.findByRole("dialog", { name: "Nueva categoría" });
    await userEvent.type(within(form).getAllByRole("textbox")[0], name);
    await userEvent.click(within(form).getByRole("button", { name: "Crear categoría" }));
  }

  it("las lista con sus productos y agrega la nueva sin salir del diálogo", async () => {
    const dialog = await openCategories();
    expect(within(dialog).getByText("1 producto")).toBeTruthy();

    await create("Ovalados");

    expect(await within(dialog).findByText("Ovalados")).toBeTruthy();
    await vi.waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Nueva categoría" })).toBeNull(),
    );
    expect(screen.getByRole("dialog", { name: "Categorías" })).toBeTruthy();
  });

  it("si la API la rechaza, conserva lo escrito", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    saveStatus = 409;
    await openCategories();
    await create("Redondos");

    expect(await screen.findByText("Ya existe ese slug.")).toBeTruthy();
    expect(screen.getByDisplayValue("Redondos")).toBeTruthy();
  });

  it("al cerrar el formulario devuelve el foco al botón que lo abrió", async () => {
    const dialog = await openCategories();
    const edit = within(dialog).getByRole("button", { name: "Editar Redondos" });
    await userEvent.click(edit);
    await screen.findByRole("dialog", { name: "Editar categoría" });
    await userEvent.keyboard("{Escape}");

    await vi.waitFor(() => expect(document.activeElement).toBe(edit));
  });

  it("elimina tras confirmar", async () => {
    const dialog = await openCategories();
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Eliminar Redondos" }),
    );
    const confirm = await screen.findByRole("alertdialog");
    await userEvent.click(within(confirm).getByRole("button", { name: "Eliminar" }));

    expect(
      await within(dialog).findByText("No hay categorías. Crea la primera."),
    ).toBeTruthy();
  });
});

describe("sesión de administrador", () => {
  it("cierra la sesión desde el panel", async () => {
    setAdminToken(fakeToken(3600));
    open("/admin/productos");

    await userEvent.click(
      (await screen.findAllByRole("button", { name: /cerrar sesión/i }))[0],
    );

    expect(await screen.findByLabelText(/contraseña|password/i)).toBeTruthy();
    expect(localStorage.getItem("admin_token")).toBeNull();
  });
});

describe("título de la pestaña", () => {
  it.each([
    ["/catalogo", "Catálogo | Irregular Mirror"],
    ["/producto/espejo-ola", "Espejo Ola | Irregular Mirror"],
    ["/producto/no-existe", "Producto no encontrado | Irregular Mirror"],
    ["/politicas/envios", /[Ee]nv.* \| Irregular Mirror/],
    ["/politicas/no-existe", "Página no encontrada | Irregular Mirror"],
  ])("en %s", async (path, title) => {
    open(path);
    await vi.waitFor(() => expect(document.title).toMatch(title));
  });
});

describe("detalle de producto", () => {
  it("distingue una falla de la API de un producto inexistente", async () => {
    open("/producto/falla", { retry: false });
    expect(await screen.findByText("Error al cargar el producto")).toBeTruthy();
    expect(document.title).toBe("Error al cargar el producto | Irregular Mirror");
  });

  it("sin conexión no lo da por inexistente, y se recupera", async () => {
    onlineManager.setOnline(false);
    try {
      open("/producto/espejo-ola");
      expect(await screen.findByText("Sin conexión")).toBeTruthy();
      expect(screen.queryByText("Producto no encontrado")).toBeNull();
      expect(document.title).not.toContain("no encontrado");
    } finally {
      onlineManager.setOnline(true);
    }
    expect(await screen.findByText("Agregar al Carrito")).toBeTruthy();
  });

  it("muestra un producto publicado después de abrir otro", async () => {
    open("/producto/espejo-ola");
    await screen.findByText("Agregar al Carrito");
    const nuevo = { ...product, id: "p2", name: "Espejo Nuevo", slug: "nuevo" };
    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = String(input);
      const data = url.includes("/categories")
        ? []
        : url.endsWith("/products/nuevo")
          ? nuevo
          : [nuevo];
      return Response.json({ success: true, data });
    });
    await userEvent.click(screen.getAllByRole("link", { name: /^Catálogo$/ })[0]);
    await userEvent.click(await screen.findByText("Espejo Nuevo"));

    expect(await screen.findByText("Agregar al Carrito")).toBeTruthy();
    expect(document.title).toBe("Espejo Nuevo | Irregular Mirror");
  });
});

describe("mejoras de la página de producto", () => {
  const wave = {
    ...product,
    category_id: "c1",
    images: ["https://img.test/ola.jpg"],
  };
  const other = { ...product, id: "p2", name: "Espejo Otro", slug: "otro" };
  const sibling = {
    ...product,
    id: "p3",
    name: "Espejo Hermano",
    slug: "hermano",
    category_id: "c1",
  };

  beforeEach(() => {
    const all = [other, wave, sibling];
    vi.mocked(fetch).mockImplementation(async (input) => {
      const slug = String(input).match(/\/products\/([^/?]+)$/)?.[1];
      const data = slug ? all.find((item) => item.slug === slug) : all;
      return Response.json({ success: true, data });
    });
  });

  it("sugiere otros productos, primero los de la misma categoría", async () => {
    open("/producto/espejo-ola");
    const section = await screen.findByRole("region", {
      name: "También te puede gustar",
    });
    expect(
      within(section)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(["Espejo Hermano", "Espejo Otro"]);
  });

  it("reinicia la cantidad al pasar a un producto sugerido", async () => {
    open("/producto/espejo-ola");
    await userEvent.click(
      await screen.findByRole("button", { name: "Aumentar cantidad" }),
    );
    expect(screen.getByText("2")).toBeTruthy();
    await userEvent.click(await screen.findByText("Espejo Hermano"));

    await screen.findByRole("heading", { level: 1, name: "Espejo Hermano" });
    expect(screen.queryByText("2")).toBeNull();
  });

  it("amplía la foto, la acerca y la cierra", async () => {
    open("/producto/espejo-ola");
    await userEvent.click(
      await screen.findByRole("button", { name: "Ampliar foto de Espejo Ola" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Acercar foto" }));
    expect(screen.getByRole("button", { name: "Alejar foto" })).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Cerrar foto" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("consultas de la tienda", () => {
  it("reutiliza el catálogo al volver a visitarlo", async () => {
    const catalogRequests = () =>
      vi.mocked(fetch).mock.calls.filter(([input]) =>
        String(input).includes("sort=newest"),
      ).length;
    open("/catalogo");
    await userEvent.click(await screen.findByText("Espejo Ola"));
    await screen.findByText("Agregar al Carrito");
    await userEvent.click(screen.getAllByRole("link", { name: /^Catálogo$/ })[0]);
    await screen.findByText("Espejo Ola");

    expect(catalogRequests()).toBe(1);
  });

  it.each(["/", "/catalogo"])("%s pide solo productos activos", async (path) => {
    open(path);
    await screen.findAllByText("Espejo Ola");

    const urls = vi.mocked(fetch).mock.calls.map(([input]) => String(input));
    const productUrls = urls.filter((url) => url.includes("/products"));
    expect(productUrls.every((url) => url.includes("active=true"))).toBe(true);
  });

  it("filtra por el id de la categoría, no por el slug", async () => {
    vi.mocked(fetch).mockImplementation(async (input) =>
      Response.json({
        success: true,
        data: String(input).includes("/categories")
          ? [{ id: "c1", name: "Redondos", slug: "redondos" }]
          : [product],
      }),
    );
    open("/catalogo");
    await userEvent.click(
      await screen.findByRole("button", { name: "Redondos" }),
    );

    await vi.waitFor(() =>
      expect(
        vi.mocked(fetch).mock.calls.some(([input]) =>
          String(input).includes("category=c1"),
        ),
      ).toBe(true),
    );
  });
});

describe("mutaciones administrativas", () => {
  function lastMutation() {
    const call = vi
      .mocked(fetch)
      .mock.calls.find(([, init]) => init?.method && init.method !== "GET");
    return (
      call && {
        url: String(call[0]),
        method: call[1]?.method,
        body: call[1]?.body && JSON.parse(String(call[1].body)),
        authorization: (call[1]?.headers as Headers).get("Authorization"),
      }
    );
  }

  beforeEach(() => {
    setAdminToken(fakeToken(3600));
  });

  it("edita un producto con PUT autenticado", async () => {
    open("/admin/productos");
    const user = userEvent.setup();
    const row = (await screen.findByText("Espejo Ola")).closest("tr")!;
    await user.click(within(row).getByRole("button", { name: /^Editar/ }));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("Producto actualizado correctamente.")).toBeTruthy();
    expect(lastMutation()).toMatchObject({
      url: "http://api.test/api/products/p1",
      method: "PUT",
      body: { name: "Espejo Ola", price: 100000, category_id: null },
      authorization: expect.stringMatching(/^Bearer /),
    });
  });

  it("elimina un producto tras confirmar", async () => {
    open("/admin/productos");
    const user = userEvent.setup();
    const row = (await screen.findByText("Espejo Ola")).closest("tr")!;
    await user.click(within(row).getByRole("button", { name: /^Eliminar/ }));
    await user.click(screen.getByRole("button", { name: "Eliminar" }));

    expect(await screen.findByText("Producto eliminado correctamente.")).toBeTruthy();
    expect(lastMutation()).toMatchObject({
      url: "http://api.test/api/products/p1",
      method: "PATCH",
      body: { is_deleted: true },
    });
  });

  it("guarda el trayecto de un departamento con sesión", async () => {
    // Radix Select usa APIs que jsdom no implementa.
    Element.prototype.hasPointerCapture = () => false;
    Element.prototype.scrollIntoView = () => {};
    open("/admin/envios");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("combobox", { name: "Antioquia" }));
    await user.click(await screen.findByRole("option", { name: "Nacional" }));

    expect(await screen.findByText("Trayecto de Antioquia guardado.")).toBeTruthy();
    expect(lastMutation()).toMatchObject({
      url: "http://api.test/api/shipping-rates/Antioquia",
      method: "PUT",
      body: { zone: "nacional" },
      authorization: expect.stringMatching(/^Bearer /),
    });
  });

  function withOrders(...orders: Order[]) {
    vi.mocked(fetch).mockImplementation(async () =>
      Response.json({ success: true, data: orders }),
    );
  }

  it("confirma un pago manual solo tras preguntar", async () => {
    open("/admin/pedidos");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "IM-1" }));
    await user.click(screen.getByRole("button", { name: "Confirmar pago manual" }));
    expect(lastMutation()).toBeUndefined();
    const confirm = await screen.findByRole("alertdialog");
    await user.click(within(confirm).getByRole("button", { name: "Confirmar pago" }));

    expect(await screen.findByText("Estado actualizado")).toBeTruthy();
    expect(lastMutation()).toMatchObject({
      url: "http://api.test/api/orders/o1/status",
      method: "PATCH",
      body: { status: "pagado" },
      authorization: expect.stringMatching(/^Bearer /),
    });
  });

  it("registra el envío con la guía, solo con el teclado, y devuelve el foco", async () => {
    withOrders({ ...order, status: "pagado" });
    open("/admin/pedidos");
    const user = userEvent.setup();
    const opener = await screen.findByRole("button", { name: "IM-1" });
    opener.focus();
    await user.keyboard("{Enter}");
    const guide = await screen.findByLabelText("Número de guía");
    guide.focus();
    await user.keyboard(" 2100001 {Enter}");

    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(lastMutation()).toMatchObject({
      url: "http://api.test/api/orders/o1/status",
      body: {
        status: "enviado",
        carrier: "Servientrega",
        tracking_number: "2100001",
      },
    });
    await vi.waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it("al despachar con la guía vacía borra la anterior", async () => {
    withOrders({ ...order, status: "pagado", tracking_number: "VIEJA" });
    open("/admin/pedidos");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "IM-1" }));
    await user.clear(screen.getByLabelText("Número de guía"));
    await user.click(screen.getByRole("button", { name: "Registrar envío" }));

    await vi.waitFor(() => expect(lastMutation()).toBeDefined());
    expect(lastMutation()?.body).toEqual({
      status: "enviado",
      carrier: "Servientrega",
      tracking_number: null,
    });
  });

  it("al despachar guarda también las notas pendientes", async () => {
    withOrders({ ...order, status: "pagado" });
    open("/admin/pedidos");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "IM-1" }));
    await user.type(screen.getByLabelText("Notas internas"), "Frágil");
    await user.click(screen.getByRole("button", { name: "Registrar envío" }));

    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const bodies = vi
      .mocked(fetch)
      .mock.calls.filter(([, init]) => init?.method === "PATCH")
      .map(([, init]) => JSON.parse(String(init?.body)));
    expect(bodies).toEqual([
      { admin_notes: "Frágil" },
      expect.objectContaining({ status: "enviado" }),
    ]);
  });

  async function correctTo(status: string) {
    Element.prototype.hasPointerCapture = () => false;
    Element.prototype.scrollIntoView = () => {};
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "IM-1" }));
    await user.click(screen.getByText("Corregir estado"));
    await user.click(screen.getByRole("combobox", { name: "Estado del pedido" }));
    await user.click(await screen.findByRole("option", { name: status }));
    return user;
  }

  it("corregir a «enviado» pide la guía", async () => {
    open("/admin/pedidos"); // pendiente: no hay otro formulario de despacho
    const user = await correctTo("enviado");
    await user.type(screen.getByLabelText("Número de guía"), "77");
    await user.click(screen.getByRole("button", { name: "Registrar envío" }));

    await vi.waitFor(() => expect(lastMutation()).toBeDefined());
    expect(lastMutation()?.body).toMatchObject({
      status: "enviado",
      tracking_number: "77",
    });
  });

  it("corregir a «cancelado» también pide confirmación", async () => {
    withOrders({ ...order, status: "entregado", payment_status: "approved" });
    open("/admin/pedidos");
    const user = await correctTo("cancelado");
    await user.click(screen.getByRole("button", { name: "Guardar estado" }));

    const confirm = await screen.findByRole("alertdialog");
    expect(confirm.textContent).toContain("no devuelve el dinero");
    expect(confirm.textContent).toContain("no se repone");
    expect(lastMutation()).toBeUndefined();
  });

  it("un guardado lento no cierra otro pedido abierto después", async () => {
    let finish = () => {};
    const saved = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const orders = [
      { ...order, status: "enviado" },
      { ...order, id: "o2", order_number: "IM-2" },
    ];
    vi.mocked(fetch).mockImplementation(async (_input, init) => {
      if (init?.method === "PATCH") await saved;
      return Response.json({ success: true, data: orders });
    });
    open("/admin/pedidos");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "IM-1" }));
    await user.click(screen.getByRole("button", { name: "Marcar entregado" }));
    await user.keyboard("{Escape}");
    await user.click(await screen.findByRole("button", { name: "IM-2" }));
    await user.type(screen.getByLabelText("Notas internas"), "Escribiendo");
    const requests = vi.mocked(fetch).mock.calls.length;
    finish();
    // La recarga posterior al guardado indica que ya terminó.
    await vi.waitFor(() =>
      expect(vi.mocked(fetch).mock.calls.length).toBeGreaterThan(requests),
    );

    expect(screen.getByRole("dialog", { name: "Pedido IM-2" })).toBeTruthy();
    expect(screen.getByDisplayValue("Escribiendo")).toBeTruthy();
  });

  it("al cerrar el formulario abierto desde el Resumen, el foco va al título", async () => {
    open("/admin/productos?nuevo=1");
    await screen.findByText("Espejo Ola");
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() =>
      expect(document.activeElement?.textContent).toBe("Productos"),
    );
  });

  it("tras eliminar un producto, el foco va al título", async () => {
    let products = [product];
    vi.mocked(fetch).mockImplementation(async (input, init) => {
      if (init?.method === "PATCH") products = [];
      return Response.json({
        success: true,
        data: String(input).includes("/products") ? products : [],
      });
    });
    open("/admin/productos");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Eliminar Espejo Ola" }));
    await user.click(screen.getByRole("button", { name: "Eliminar" }));
    await screen.findByText("No hay productos. Crea el primero.");
    await vi.waitFor(() =>
      expect(document.activeElement?.textContent).toBe("Productos"),
    );
  });

  it("si la fila sale del filtro, el foco pasa al título", async () => {
    let status: Order["status"] = "pagado";
    vi.mocked(fetch).mockImplementation(async (_input, init) => {
      if (init?.method === "PATCH") status = "enviado";
      return Response.json({ success: true, data: [{ ...order, status }] });
    });
    open("/admin/pedidos?estado=pagado");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "IM-1" }));
    await user.click(screen.getByRole("button", { name: "Registrar envío" }));

    await vi.waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("heading", { level: 1, name: "Pedidos" }),
      ),
    );
  });

  it("al cancelar un pedido pagado avisa que no se devuelve el dinero", async () => {
    withOrders({ ...order, status: "pagado", payment_status: "approved" });
    open("/admin/pedidos");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "IM-1" }));
    const cancel = screen.getByRole("button", { name: "Cancelar pedido" });
    await user.click(cancel);
    const confirm = await screen.findByRole("alertdialog");
    expect(confirm.textContent).toContain("no devuelve el dinero");
    await user.click(within(confirm).getByRole("button", { name: "Volver" }));

    expect(lastMutation()).toBeUndefined();
    await vi.waitFor(() => expect(document.activeElement).toBe(cancel));
  });

  it("guarda las notas internas sin cerrar el pedido", async () => {
    open("/admin/pedidos");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "IM-1" }));
    await user.type(screen.getByLabelText("Notas internas"), "Llamar antes");
    await user.click(screen.getByRole("button", { name: "Guardar notas" }));

    expect(await screen.findByText("Pedido actualizado")).toBeTruthy();
    expect(lastMutation()).toMatchObject({
      url: "http://api.test/api/orders/o1",
      method: "PATCH",
      body: { admin_notes: "Llamar antes" },
    });
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("filtra los pedidos desde la dirección", async () => {
    withOrders(order, { ...order, id: "o2", order_number: "IM-2", status: "pagado" });
    open("/admin/pedidos?estado=pagado");

    expect(await screen.findByRole("button", { name: "IM-2" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "IM-1" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /^todos \(2\)/ }));
    expect(screen.getByRole("button", { name: "IM-1" })).toBeTruthy();
    expect(window.location.search).toBe("");
  });

  it("oculta un producto desde la lista sin tocar lo demás", async () => {
    open("/admin/productos");
    await userEvent.click(
      await screen.findByRole("switch", { name: "Mostrar Espejo Ola en la tienda" }),
    );

    expect(await screen.findByText("Espejo Ola quedó oculto en la tienda.")).toBeTruthy();
    expect(lastMutation()).toMatchObject({
      url: "http://api.test/api/products/p1",
      method: "PUT",
    });
    // Reenviar el nombre o el precio revertiría un cambio hecho en otra pestaña.
    expect(lastMutation()?.body).toEqual({ is_active: false });
  });

  it("duplica un producto como copia oculta y sin stock", async () => {
    open("/admin/productos");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Duplicar Espejo Ola" }));
    await user.click(await screen.findByRole("button", { name: "Crear producto" }));

    expect(await screen.findByText("Producto creado correctamente.")).toBeTruthy();
    expect(lastMutation()).toMatchObject({
      url: "http://api.test/api/products",
      method: "POST",
      body: {
        name: "Espejo Ola (copia)",
        slug: "espejo-ola-copia",
        price: 100000,
        stock: 0,
        is_active: false,
      },
    });
  });
});
