import type { PaymentPage } from "../../application/ports";
import type { CreateOrderResult, ShippingDetails } from "../../domain/order";

const CHECKOUT_URL = "https://checkout.wompi.co/p/";

/** Web Checkout de Wompi: formulario GET con la firma que generó la API. */
export function buildCheckoutUrl(
  payment: CreateOrderResult["wompi"],
  details: ShippingDetails,
  redirectUrl: string,
): string {
  const phone = details.customer_phone.replace(/\D/g, "").replace(/^57(?=\d{10}$)/, "");
  const params = new URLSearchParams({
    "public-key": payment.publicKey,
    currency: payment.currency,
    "amount-in-cents": String(payment.amountInCents),
    reference: payment.reference,
    "signature:integrity": payment.integritySignature,
    "redirect-url": redirectUrl,
    "customer-data:email": details.customer_email,
    "customer-data:full-name": details.customer_name,
    "customer-data:phone-number": phone,
    "customer-data:phone-number-prefix": "+57",
  });

  // Wompi exige la dirección completa o nada; el departamento es opcional aquí.
  if (details.shipping_department) {
    params.set("shipping-address:address-line-1", details.shipping_address);
    params.set("shipping-address:country", "CO");
    params.set("shipping-address:city", details.shipping_city);
    params.set("shipping-address:region", details.shipping_department);
    params.set("shipping-address:phone-number", phone);
  }

  return `${CHECKOUT_URL}?${params}`;
}

export const wompiCheckoutPage: PaymentPage = {
  open(payment, details) {
    const redirectUrl = `${window.location.origin}/pago/resultado`;
    window.location.assign(buildCheckoutUrl(payment, details, redirectUrl));
  },
};
