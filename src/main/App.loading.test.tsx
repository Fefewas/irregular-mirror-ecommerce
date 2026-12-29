import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import App from "./App";

const download = vi.hoisted(() => {
  let finish = () => {};
  const done = new Promise<void>((resolve) => (finish = resolve));
  return { done, finish: () => finish() };
});

vi.mock("../presentation/pages/About", async () => {
  await download.done;
  return { default: () => <p>Página descargada</p> };
});

it("avisa que está cargando mientras se descarga la página elegida", async () => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("fetch", async () => Response.json({ success: true, data: [] }));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <App />
    </QueryClientProvider>,
  );

  await userEvent.click(screen.getAllByRole("link", { name: "Nosotros" })[0]);
  expect(await screen.findByText("Cargando página…")).toBeTruthy();

  download.finish();
  expect(await screen.findByText("Página descargada")).toBeTruthy();
});
