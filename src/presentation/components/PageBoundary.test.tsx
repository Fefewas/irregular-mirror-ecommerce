import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { lazyPage } from "../lib/lazyPage";
import PageBoundary from "./PageBoundary";

afterEach(cleanup);

it("avisa si una página no se puede descargar y permite ir a otra", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const Broken = lazyPage(() => Promise.reject(new Error("sin conexión")));
  render(
    <MemoryRouter initialEntries={["/rota"]}>
      <Link to="/otra">Otra</Link>
      <PageBoundary>
        <Routes>
          <Route path="/rota" element={<Broken />} />
          <Route path="/otra" element={<p>Otra página</p>} />
        </Routes>
      </PageBoundary>
    </MemoryRouter>,
  );

  expect((await screen.findByRole("alert")).textContent).toContain(
    "No pudimos cargar esta página",
  );
  expect(screen.getByRole("button", { name: "Recargar página" })).toBeTruthy();

  await userEvent.click(screen.getByRole("link", { name: "Otra" }));
  expect(await screen.findByText("Otra página")).toBeTruthy();
});

it("vuelve a descargar la página fallida al pulsar otra vez su enlace", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const load = vi
    .fn<() => Promise<{ default: () => React.JSX.Element }>>()
    .mockRejectedValueOnce(new Error("sin conexión"))
    .mockResolvedValue({ default: () => <p>Catálogo listo</p> });
  const Page = lazyPage(load);
  render(
    <MemoryRouter initialEntries={["/pagina"]}>
      <Link to="/pagina">Página</Link>
      <PageBoundary>
        <Routes>
          <Route path="/pagina" element={<Page />} />
        </Routes>
      </PageBoundary>
    </MemoryRouter>,
  );
  await screen.findByRole("alert");
  expect(load).toHaveBeenCalledTimes(1);

  await userEvent.click(screen.getByRole("link", { name: "Página" }));
  expect(await screen.findByText("Catálogo listo")).toBeTruthy();
  expect(load).toHaveBeenCalledTimes(2);
});

it.each([
  { site: "responde", ok: true, reloads: 1 },
  { site: "no responde", ok: false, reloads: 0 },
])(
  "si el reintento también falla y el sitio $site, recarga $reloads veces",
  async ({ ok, reloads }) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const reload = vi.fn();
    vi.stubGlobal("location", {
      href: "http://localhost/pagina",
      pathname: "/pagina",
      reload,
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: ok ? 200 : 503 })),
    );
    const load = vi.fn(() => Promise.reject(new Error("fallo recordado")));
    const Page = lazyPage(load);
    render(
      <MemoryRouter initialEntries={["/pagina"]}>
        <Link to="/pagina">Página</Link>
        <PageBoundary>
          <Routes>
            <Route path="/pagina" element={<Page />} />
          </Routes>
        </PageBoundary>
      </MemoryRouter>,
    );
    await screen.findByRole("alert");
    expect(reload).not.toHaveBeenCalled(); // el primer fallo solo avisa

    await userEvent.click(screen.getByRole("link", { name: "Página" }));
    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    expect(
      await screen.findByText(
        ok ? "Cargando página…" : "No pudimos cargar esta página",
      ),
    ).toBeTruthy();
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(reloads));
  },
);

it("no recarga si el cliente ya se fue a otra página", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const location = {
    href: "http://localhost/pagina",
    pathname: "/pagina",
    reload: vi.fn(),
  };
  vi.stubGlobal("location", location);
  const probe = vi.fn(async () => new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", probe);
  let failRetry = () => {};
  const load = vi
    .fn<() => Promise<never>>()
    .mockRejectedValueOnce(new Error("sin conexión"))
    .mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          failRetry = () => reject(new Error("sin conexión"));
        }),
    );
  const Page = lazyPage(load);
  render(
    <MemoryRouter initialEntries={["/pagina"]}>
      <Link to="/pagina">Página</Link>
      <Link to="/checkout">Pagar</Link>
      <PageBoundary>
        <Routes>
          <Route path="/pagina" element={<Page />} />
          <Route path="/checkout" element={<input aria-label="Nombre" />} />
        </Routes>
      </PageBoundary>
    </MemoryRouter>,
  );
  await screen.findByRole("alert");
  await userEvent.click(screen.getByRole("link", { name: "Página" }));
  await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(2));

  await userEvent.click(screen.getByRole("link", { name: "Pagar" }));
  location.pathname = "/checkout";
  await userEvent.type(await screen.findByLabelText("Nombre"), "Ana");
  failRetry();
  await vi.waitFor(() => expect(probe).toHaveBeenCalled());
  await new Promise((resolve) => setTimeout(resolve, 50));

  expect(location.reload).not.toHaveBeenCalled();
  expect(screen.getByLabelText<HTMLInputElement>("Nombre").value).toBe("Ana");
});

it("vuelve a descargar la página fallida al regresar desde otra sección", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const load = vi
    .fn<() => Promise<{ default: () => React.JSX.Element }>>()
    .mockRejectedValueOnce(new Error("sin conexión"))
    .mockResolvedValue({ default: () => <p>Productos listos</p> });
  const Page = lazyPage(load);
  render(
    <MemoryRouter initialEntries={["/panel"]}>
      <Link to="/panel">Panel</Link>
      <Link to="/ingreso">Ingreso</Link>
      <Routes>
        {/* Cada sección tiene su propio límite, como la tienda y el panel. */}
        <Route
          path="/panel"
          element={
            <PageBoundary>
              <Page />
            </PageBoundary>
          }
        />
        <Route path="/ingreso" element={<p>Ingresa</p>} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByRole("alert");

  await userEvent.click(screen.getByRole("link", { name: "Ingreso" }));
  await screen.findByText("Ingresa");
  await userEvent.click(screen.getByRole("link", { name: "Panel" }));

  expect(await screen.findByText("Productos listos")).toBeTruthy();
  expect(load).toHaveBeenCalledTimes(2);
});
