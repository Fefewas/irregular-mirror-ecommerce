import { describe, expect, it } from "vitest";
import { buildCheckoutUrl } from "./wompiCheckoutPage";

const payment = {
  publicKey: "pub_test_x",
  currency: "COP" as const,
  amountInCents: 9500000,
  reference: "IM-20261228-ABC123",
  integritySignature: "firma",
};
const details = {
  customer_name: "Ana Ruiz",
  customer_email: "ana@example.com",
  customer_phone: "+57 300 555 0101",
  shipping_address: "Calle 10 # 2-30",
  shipping_city: "Cali",
  expected_shipping_cost: 25000,
  expected_subtotal: 100000,
  accepts_data_policy: true,
  data_policy_version: "2026-12-30",
};

const build = (department = "") =>
  new URL(
    buildCheckoutUrl(
      payment,
      { ...details, shipping_department: department },
      "https://tienda.test/pago/resultado",
    ),
  );

describe("Web Checkout de Wompi", () => {
  it("envía los datos firmados del pedido", () => {
    const url = build();

    expect(url.origin + url.pathname).toBe("https://checkout.wompi.co/p/");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      "public-key": "pub_test_x",
      currency: "COP",
      "amount-in-cents": "9500000",
      reference: "IM-20261228-ABC123",
      "signature:integrity": "firma",
      "redirect-url": "https://tienda.test/pago/resultado",
      "customer-data:phone-number": "3005550101",
    });
    expect(url.searchParams.has("shipping-address:city")).toBe(false);
  });

  it("incluye la dirección completa cuando hay departamento", () => {
    expect(
      build("Valle del Cauca").searchParams.get("shipping-address:region"),
    ).toBe("Valle del Cauca");
  });
});
