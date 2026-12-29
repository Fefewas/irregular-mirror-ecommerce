import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import WhatsAppButton from "../components/layout/WhatsAppButton";
import { buildPolicies, visiblePolicies } from "./policies";
import { store, type StoreInfo } from "./store";

const complete: StoreInfo = {
  ...store,
  legalName: "Tienda de Prueba",
  taxId: "900000000-0",
  address: "Calle 1",
  city: "Cali",
  phone: "6020000000",
  warranty: "1 año",
  breakageRemedy: "Te enviamos otro.",
  breakageReportTime: "3 días hábiles",
};

afterEach(cleanup);

describe("publicación de políticas", () => {
  it("en producción oculta solo las que tienen datos pendientes", () => {
    const list = buildPolicies({ ...complete, warranty: null });

    expect(visiblePolicies(list, false).map((policy) => policy.slug)).toEqual([
      "envios",
      "datos-personales",
      "terminos",
    ]);
    expect(visiblePolicies(list, true)).toHaveLength(4);
  });

  it("con todos los datos publica las cuatro sin marcas de pendiente", () => {
    const list = visiblePolicies(buildPolicies(complete), false);
    expect(list).toHaveLength(4);
    expect(JSON.stringify(list)).not.toContain("[falta");
  });
});

describe("botón de WhatsApp", () => {
  it("no aparece sin número", () => {
    render(<WhatsAppButton number={null} />);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("menciona el producto que se está viendo", () => {
    render(<WhatsAppButton number="573000000000" productName="Espejo Ola" />);
    const url = new URL(screen.getByRole<HTMLAnchorElement>("link").href);
    expect(url.pathname).toBe("/573000000000");
    expect(url.searchParams.get("text")).toContain("Espejo Ola");
  });
});
