import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ShippingConfig, ShippingRate } from "../../../domain/shipping";
import { services } from "../../../main/container";
import { ServicesContext } from "../../services";
import AdminShipping from "./AdminShipping";

let rates: ShippingRate[];
let config: ShippingConfig;

beforeEach(() => {
  // Radix Select usa APIs que jsdom no implementa.
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.scrollIntoView = () => {};
  rates = [{ department: "Bogotá D.C.", zone: null, updated_at: "" }];
  config = {
    zones: [
      { zone: "urbano", first_kg: 7800, extra_kg: 3600, heavy_min: 21000, heavy_per_kg: 700 },
      { zone: "especial", first_kg: 34500, extra_kg: 12000, heavy_min: null, heavy_per_kg: null },
    ],
    settings: {
      light_max_kg: 6,
      light_factor: 222,
      heavy_factor: 400,
      insurance_pct: 1,
      light_insurance_min: 800,
      heavy_insurance_min: 7000,
      packing_cost: 0,
      margin_pct: 0,
      rounding: 1000,
      max_side_cm: 250,
      max_weight_kg: 150,
    },
  };
  vi.spyOn(services.shipping, "list").mockImplementation(async () => rates);
  vi.spyOn(services.shipping, "getConfig").mockImplementation(async () => config);
});

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
});

function open() {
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
  return client;
}

async function chooseZone(name: string) {
  await userEvent.click(await screen.findByRole("combobox", { name: "Bogotá D.C." }));
  await userEvent.click(await screen.findByRole("option", { name }));
}

/** Primer campo con ese nombre: el del trayecto urbano. */
const field = async (name: string) =>
  (await screen.findAllByLabelText<HTMLInputElement>(name))[0];
const saveUrban = () =>
  screen.getByRole<HTMLButtonElement>("button", { name: "Guardar tarifa urbano" });

it("asigna y quita el trayecto de un departamento", async () => {
  const update = vi
    .spyOn(services.shipping, "updateDepartmentZone")
    .mockImplementation(async (department, zone) => {
      rates = [{ department, zone, updated_at: "" }];
      return rates[0];
    });
  open();
  await chooseZone("Urbano");
  expect(update).toHaveBeenLastCalledWith("Bogotá D.C.", "urbano");
  expect(await screen.findByText(/Con cobertura: 1 de 1/)).toBeTruthy();

  await chooseZone("Sin cobertura");
  expect(update).toHaveBeenLastCalledWith("Bogotá D.C.", null);
});

it("si no se guarda el trayecto, sigue mostrando el anterior", async () => {
  vi.spyOn(services.shipping, "updateDepartmentZone").mockRejectedValue(
    new Error("caída"),
  );
  open();
  await chooseZone("Urbano");
  const select = screen.getByRole("combobox", { name: "Bogotá D.C." });
  await vi.waitFor(() => expect(select.hasAttribute("disabled")).toBe(false));
  expect(within(select).getByText("Sin cobertura")).toBeTruthy();
});

it("guarda la tarifa completa del trayecto, también si falla la recarga", async () => {
  const update = vi
    .spyOn(services.shipping, "updateZone")
    .mockImplementation(async (zone, tariff) => {
      vi.mocked(services.shipping.getConfig).mockRejectedValue(new Error("caída"));
      return { zone, ...tariff };
    });
  open();
  const input = await field("Tarifa por kilo, caja pesada");
  expect(saveUrban().disabled).toBe(true);
  await userEvent.clear(input);
  await userEvent.type(input, "1.250");
  await userEvent.click(saveUrban());

  expect(update).toHaveBeenCalledWith("urbano", {
    first_kg: 7800,
    extra_kg: 3600,
    heavy_min: 21000,
    heavy_per_kg: 1250,
  });
  await vi.waitFor(() => expect(input.value).toBe("1250"));
  expect(saveUrban().disabled).toBe(true);
});

it("no guarda valores que no son pesos y explica el error en el campo", async () => {
  open();
  const input = await field("Kilo inicial");
  await userEvent.clear(input);
  expect(saveUrban().disabled).toBe(true);
  await userEvent.type(input, "25,5");

  const id = input.getAttribute("aria-describedby") ?? "";
  expect(document.getElementById(id)?.textContent).toMatch(/sin decimales/);
  expect(saveUrban().disabled).toBe(true);
});

it("conserva lo escrito y actualiza lo demás si cambió otra persona", async () => {
  const client = open();
  const first = await field("Kilo inicial");
  await userEvent.clear(first);
  await userEvent.type(first, "9000");

  const [urbano, especial] = config.zones;
  config = {
    ...config,
    zones: [{ ...urbano, first_kg: 8000, extra_kg: 4000 }, especial],
  };
  await act(() => client.invalidateQueries());
  await vi.waitFor(async () =>
    expect((await field("Kilo adicional")).value).toBe("4000"),
  );
  expect(first.value).toBe("9000");

  vi.mocked(services.shipping.getConfig).mockRejectedValue(new Error("caída"));
  await act(() => client.invalidateQueries());
  expect((await screen.findByRole("alert")).textContent).toMatch(/actualizar/);
  expect(first.value).toBe("9000");
});

it("guarda los ajustes con decimales y margen negativo", async () => {
  const update = vi
    .spyOn(services.shipping, "updateSettings")
    .mockImplementation(async (settings) => settings);
  open();
  const margin = await field("Margen (%)");
  await userEvent.clear(margin);
  await userEvent.type(margin, "-12,5");
  await userEvent.click(
    screen.getByRole("button", { name: "Guardar ajustes del cálculo" }),
  );
  expect(update).toHaveBeenCalledWith({ ...config.settings, margin_pct: -12.5 });
});

it("sin conexión no pide ejecutar la migración", async () => {
  onlineManager.setOnline(false);
  open();
  expect(await screen.findByText(/Sin conexión/)).toBeTruthy();
  expect(screen.queryByText(/migración/)).toBeNull();
});
