import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { services } from "../../../main/container";
import { ServicesContext } from "../../services";
import AdminShipping from "./AdminShipping";

let cost: number | null;

async function open(department: string) {
  vi.spyOn(services.shipping, "list").mockImplementation(async () => [
    { department, cost, updated_at: "" },
  ]);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <ServicesContext value={services}>
        <AdminShipping />
      </ServicesContext>
    </QueryClientProvider>,
  );
  return {
    input: await screen.findByLabelText<HTMLInputElement>(department),
    /** Otra persona cambió la tarifa y llega con la siguiente consulta. */
    receive: (next: number) => {
      cost = next;
      return act(() => client.invalidateQueries());
    },
    failReload: () => {
      vi.mocked(services.shipping.list).mockRejectedValue(new Error("caída"));
      return act(() => client.invalidateQueries());
    },
  };
}

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
});

it("muestra la tarifa que cambió otra persona", async () => {
  cost = 25000;
  const { input, receive } = await open("Antioquia");
  await receive(40000);

  await vi.waitFor(() => expect(input.value).toBe("40000"));
  const save = screen.getByRole<HTMLButtonElement>("button");
  expect(save.disabled).toBe(true);
});

it("conserva lo que se está escribiendo si llega otra tarifa", async () => {
  cost = 25000;
  const { input, receive } = await open("Antioquia");
  await userEvent.clear(input);
  await userEvent.type(input, "30000");
  await receive(40000);

  await screen.findByText(/40\.000/);
  expect(input.value).toBe("30000");
});

it("conserva lo escrito si falla una recarga", async () => {
  cost = 25000;
  const { input, failReload } = await open("Antioquia");
  await userEvent.clear(input);
  await userEvent.type(input, "30000");
  await failReload();

  expect((await screen.findByRole("alert")).textContent).toMatch(/actualizar/);
  expect(screen.getByLabelText<HTMLInputElement>("Antioquia").value).toBe("30000");
});

it("sin conexión no pide ejecutar la migración", async () => {
  onlineManager.setOnline(false);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ServicesContext value={services}>
        <AdminShipping />
      </ServicesContext>
    </QueryClientProvider>,
  );
  expect(await screen.findByText(/Sin conexión/)).toBeTruthy();
  expect(screen.queryByText(/migración/)).toBeNull();
});

it.each([
  ["falla la recarga", () => {}],
  ["se cae la conexión", () => onlineManager.setOnline(false)],
])("muestra la tarifa guardada y deja revertirla si %s", async (_, disrupt) => {
  cost = 10000;
  const { input } = await open("Antioquia");
  vi.spyOn(services.shipping, "updateCost").mockImplementation(
    async (department, next) => {
      vi.mocked(services.shipping.list).mockRejectedValue(new Error("caída"));
      disrupt();
      return { department, cost: next, updated_at: "" };
    },
  );
  const save = screen.getByRole<HTMLButtonElement>("button");
  await userEvent.clear(input);
  await userEvent.type(input, "25000");
  await userEvent.click(save);
  expect(await screen.findByText(/25\.000/)).toBeTruthy();

  await userEvent.clear(input);
  await userEvent.type(input, "10000");
  await vi.waitFor(() => expect(save.disabled).toBe(false));
});

it("asocia el error al campo aunque el departamento tenga espacios", async () => {
  cost = null;
  const { input } = await open("Bogotá D.C.");
  await userEvent.type(input, "25,5");

  const id = input.getAttribute("aria-describedby") ?? "";
  expect(document.getElementById(id)?.textContent).toMatch(/sin decimales/);
  expect(id).not.toMatch(/\s/);
});
