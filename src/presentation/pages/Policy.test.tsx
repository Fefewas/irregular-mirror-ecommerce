import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { act, cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { services } from "../../main/container";
import { ServicesContext } from "../services";
import Policy from "./Policy";

function open() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <ServicesContext value={services}>
        <MemoryRouter initialEntries={["/politicas/envios"]}>
          <Routes>
            <Route path="/politicas/:slug" element={<Policy />} />
          </Routes>
        </MemoryRouter>
      </ServicesContext>
    </QueryClientProvider>,
  );
  return client;
}

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
});

it("conserva la lista de destinos si falla una recarga", async () => {
  const list = vi
    .spyOn(services.shipping, "list")
    .mockResolvedValue([{ department: "Caldas", zone: "nacional", updated_at: "" }]);
  const client = open();
  expect(await screen.findByText("Caldas")).toBeTruthy();

  list.mockRejectedValue(new Error("caída"));
  await act(async () => {
    await client.invalidateQueries();
    // React Query avisa a la pantalla en el siguiente ciclo.
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
  expect(client.getQueryState(["shipping-rates"])?.status).toBe("error");
  expect(screen.getByText("Caldas")).toBeTruthy();
});

it("sin conexión no dice que falten destinos", async () => {
  onlineManager.setOnline(false);
  open();
  expect(await screen.findByText(/Sin conexión/)).toBeTruthy();
  expect(screen.queryByText(/no hay destinos/)).toBeNull();
});
