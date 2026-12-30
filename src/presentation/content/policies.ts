/**
 * Borradores de las políticas: debe revisarlos un abogado antes de publicarlos.
 * Plazos tomados de la Ley 1480 de 2011 (arts. 8, 11, 47, 50 y 51, con los
 * cambios de la Ley 2439 de 2024), la Ley 1581 de 2012 (arts. 8, 14 y 15) y el
 * Decreto 1377 de 2013 (art. 13). Consultados el 2026-12-29.
 */
import { store as storeInfo, type StoreInfo } from "./store";

export type PolicySection = {
  heading: string;
  paragraphs?: string[];
  items?: string[];
};

export type Policy = {
  slug: string;
  title: string;
  sections: PolicySection[];
  /** Datos del negocio que faltan para poder publicarla. */
  missing: string[];
};

export const DATA_POLICY_PATH = "/politicas/datos-personales";

type Need = (value: string | null, label: string) => string;

function build(
  slug: string,
  title: string,
  write: (need: Need) => PolicySection[],
): Policy {
  const missing = new Set<string>();
  const sections = write((value, label) => {
    if (value) return value;
    missing.add(label);
    return `[falta: ${label}]`;
  });
  return { slug, title, sections, missing: [...missing] };
}

export function buildPolicies(store: StoreInfo): Policy[] {
  const seller = (need: Need) => [
    `Nombre o razón social: ${need(store.legalName, "razón social")}`,
    `NIT: ${need(store.taxId, "NIT")}`,
    `Dirección: ${need(store.address, "dirección")}, ${need(store.city, "ciudad")}, Colombia`,
    `Teléfono: ${need(store.phone, "teléfono")}`,
    `Correo: ${store.email}`,
  ];

  return [
    build("envios", "Envíos y entregas", (need) => [
      {
        heading: "Cuánto tarda",
        paragraphs: [
          `Tu pedido llega en ${store.deliveryTime} desde que se aprueba el pago.`,
          "Si no cumplimos ese plazo o el producto no está disponible, puedes cancelar la compra y te devolvemos todo lo pagado, sin descuentos, en máximo 15 días calendario.",
        ],
      },
      {
        heading: "Cuánto cuesta",
        paragraphs: [
          "El envío depende del tamaño y el peso de cada espejo empacado, de su valor y del departamento de entrega. Verás el costo exacto y el total antes de pagar.",
        ],
      },
      {
        heading: "Si el espejo llega roto",
        paragraphs: [
          `Escríbenos a ${store.email} con el número del pedido y fotos del espejo y del empaque, dentro de ${need(store.breakageReportTime, "plazo para reportar roturas")} desde la entrega.`,
          need(store.breakageRemedy, "qué se ofrece por roturas"),
          "Esto no limita la garantía legal ni tu derecho a pedir la reversión del pago.",
        ],
      },
    ]),

    build("cambios-y-garantia", "Cambios, retracto y garantía", (need) => [
      {
        heading: "Derecho de retracto",
        paragraphs: [
          "Puedes arrepentirte de la compra dentro de los 5 días hábiles siguientes a la entrega, sin dar explicaciones.",
          `Escríbenos a ${store.email} con el número del pedido. Debes devolver el espejo en las mismas condiciones en que lo recibiste, y el transporte de la devolución corre por tu cuenta.`,
          "Te devolvemos el dinero en máximo 15 días calendario desde que ejerces el derecho, devuelves el producto y nos das los datos necesarios para el reembolso. Se hace al mismo medio de pago o al que acordemos contigo.",
          "El retracto no aplica a espejos hechos según tus especificaciones o claramente personalizados.",
        ],
      },
      {
        heading: "Garantía",
        paragraphs: [
          `Nuestros espejos tienen garantía de ${need(store.warranty, "duración de la garantía")} desde la entrega.`,
          "Cubre los defectos del producto: lo reparamos gratis, incluido el transporte necesario. Si no se puede reparar, lo cambiamos o te devolvemos el dinero. Si la falla se repite, tú eliges entre una nueva reparación, el cambio o la devolución del dinero.",
        ],
      },
      {
        heading: "Reversión del pago",
        paragraphs: [
          "Si pagaste por medios electrónicos, puedes pedir la reversión en caso de fraude, operación no solicitada, producto no recibido, equivocado o defectuoso.",
          "Tienes 5 días hábiles desde que conociste el problema, recibiste el producto o debiste recibirlo para presentarnos la queja, devolver el producto si corresponde y avisar a la entidad que emitió tu medio de pago.",
        ],
      },
    ]),

    build("datos-personales", "Tratamiento de datos personales", (need) => [
      { heading: "Responsable", items: seller(need) },
      {
        heading: "Qué datos usamos y para qué",
        paragraphs: [
          "Al comprar nos das tu nombre, correo, teléfono, dirección de entrega y notas de envío. Los recolectamos, guardamos, consultamos y compartimos solo para:",
        ],
        items: [
          "Procesar tu pedido y su pago.",
          "Entregarlo y comunicarnos contigo sobre él.",
          "Atender garantías, devoluciones, consultas y reclamos.",
          "Cumplir obligaciones legales, contables y tributarias.",
        ],
      },
      {
        heading: "Con quién los compartimos",
        paragraphs: [
          "Con Wompi para el pago, con la transportadora para la entrega y con los proveedores tecnológicos que alojan la tienda y envían los correos, que pueden estar fuera de Colombia. No vendemos tus datos. Los datos de tu tarjeta los recibe Wompi, no esta tienda.",
        ],
      },
      {
        heading: "Tus derechos",
        items: [
          "Conocer, actualizar y corregir tus datos.",
          "Pedir prueba de la autorización que nos diste.",
          "Saber qué uso les hemos dado.",
          "Revocar la autorización o pedir que los eliminemos, salvo que la ley nos obligue a conservarlos.",
          "Consultarlos gratis.",
          "Presentar quejas ante la Superintendencia de Industria y Comercio.",
        ],
      },
      {
        heading: "Cómo ejercerlos",
        paragraphs: [
          `El área de servicio al cliente atiende tus solicitudes en ${store.email}. Indica tu nombre, qué necesitas y cómo responderte.`,
          "Respondemos las consultas en máximo 10 días hábiles y los reclamos en máximo 15 días hábiles. Si necesitamos más tiempo, te diremos el motivo y la nueva fecha, que no superará 5 días hábiles más para consultas ni 8 para reclamos.",
        ],
      },
      {
        heading: "Vigencia",
        paragraphs: [
          `Esta política rige desde el ${store.dataPolicyDate}. Conservamos los datos mientras se necesiten para estas finalidades y durante el tiempo que exija la ley. Avisaremos los cambios importantes antes de aplicarlos.`,
        ],
      },
    ]),

    build("terminos", "Términos y condiciones", (need) => [
      { heading: "Quién vende", items: seller(need) },
      {
        heading: "Precios y pago",
        paragraphs: [
          "Los precios están en pesos colombianos. Antes de pagar verás el precio de cada producto, el envío y el total.",
          "El pago se hace en Wompi, con los medios disponibles allí. El pedido se confirma cuando Wompi aprueba el pago.",
        ],
      },
      {
        heading: "Productos",
        paragraphs: [
          "Los espejos se elaboran de forma artesanal, así que cada pieza puede tener pequeñas diferencias frente a las fotos. Las medidas y materiales están en la página de cada producto.",
        ],
      },
      {
        heading: "Ayuda y reclamos",
        paragraphs: [
          `Escríbenos a ${store.email} con tu número de pedido. También puedes acudir a la Superintendencia de Industria y Comercio.`,
        ],
      },
    ]),
  ];
}

export const policies = buildPolicies(storeInfo);

/** En producción solo se ven las completas; en desarrollo, todas. */
export function visiblePolicies(
  list: Policy[] = policies,
  showDrafts: boolean = import.meta.env.DEV,
): Policy[] {
  return list.filter((policy) => showDrafts || policy.missing.length === 0);
}
