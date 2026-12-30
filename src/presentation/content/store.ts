/**
 * Datos del negocio que se muestran al cliente. Lo que aún no se conoce queda
 * en null: las políticas que lo necesitan no se publican hasta completarlo.
 */
export type StoreInfo = {
  /** Razón social o nombre completo del vendedor. */
  legalName: string | null;
  /** NIT o cédula, con dígito de verificación. */
  taxId: string | null;
  /** Dirección de notificación judicial. */
  address: string | null;
  city: string | null;
  phone: string | null;
  email: string;
  /** Con indicativo y sin signos: 57 y diez dígitos. */
  whatsapp: string | null;
  deliveryTime: string;
  /** Duración de la garantía, por ejemplo «1 año». */
  warranty: string | null;
  /** Qué se ofrece si el espejo llega roto, como frase completa. */
  breakageRemedy: string | null;
  /** Plazo para avisar una rotura, por ejemplo «3 días hábiles». */
  breakageReportTime: string | null;
  /**
   * Entrada en vigencia de la política de datos. Si cambias el texto, cambia
   * también DATA_POLICY_VERSION en api/src/domain/order.ts.
   */
  dataPolicyDate: string;
};

export const store: StoreInfo = {
  legalName: null,
  taxId: null,
  address: null,
  city: "Barranquilla",
  phone: "+57 323 6194773",
  email: "irregularmirror.barranquilla@gmail.com",
  whatsapp: "573236194773",
  deliveryTime: "5 a 10 días hábiles",
  warranty: null,
  breakageRemedy: null,
  breakageReportTime: null,
  dataPolicyDate: "2026-12-30",
};

export const SIC_URL = "https://www.sic.gov.co";

export function whatsAppUrl(number: string, productName?: string | null) {
  const text = productName
    ? `Hola, tengo una pregunta sobre ${productName}.`
    : "Hola, tengo una pregunta sobre la tienda.";
  return whatsAppMessageUrl(number, text);
}

export function whatsAppMessageUrl(number: string, text: string) {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
