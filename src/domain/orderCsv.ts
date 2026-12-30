import { localDay, type Order } from "./order";

const COLUMNS: [string, (order: Order) => string | number | null | undefined][] =
  [
    ["Pedido", (order) => order.order_number],
    ["Fecha", (order) => localDay(new Date(order.created_at))],
    ["Estado", (order) => order.status],
    ["Cliente", (order) => order.customer_name],
    ["Correo", (order) => order.customer_email],
    // Sin el «+» inicial, que habría que neutralizar como fórmula.
    ["Teléfono", (order) => order.customer_phone.replace(/^\s*\+/, "")],
    ["Departamento", (order) => order.shipping_department],
    ["Ciudad", (order) => order.shipping_city],
    ["Dirección", (order) => order.shipping_address],
    [
      "Productos",
      (order) =>
        order.items
          .map((item) => `${item.quantity} × ${item.product_name}`)
          .join(", "),
    ],
    ["Subtotal", (order) => order.subtotal],
    ["Envío", (order) => order.shipping_cost],
    ["Total", (order) => order.total],
    ["Transportadora", (order) => order.carrier],
    ["Guía", (order) => order.tracking_number],
  ];

function cell(value: string | number | null | undefined): string {
  if (typeof value === "number") return String(value).replace(".", ",");
  let text = value ?? "";
  // El texto lo escribe el cliente: con apóstrofo, Excel no lo ejecuta como fórmula.
  if (/^\s*[=+\-@]/.test(text)) text = `'${text}`;
  return /[";\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** CSV para Excel en español: punto y coma, coma decimal y marca UTF-8. */
export function ordersToCsv(orders: Order[]): string {
  const rows = [
    COLUMNS.map(([title]) => title),
    ...orders.map((order) => COLUMNS.map(([, read]) => cell(read(order)))),
  ];
  return `\uFEFF${rows.map((row) => row.join(";")).join("\r\n")}\r\n`;
}
