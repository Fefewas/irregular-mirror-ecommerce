import nodemailer, { type Transporter } from "nodemailer";
import type { PaymentNotifier } from "../../application/ports/services";
import type { OrderRow } from "../../domain/order";

type EmailConfig = {
  host: string | undefined;
  port: string | undefined;
  user: string | undefined;
  pass: string | undefined;
  from: string | undefined;
  /** Recibe los avisos de venta. Vacío = no se envían. */
  adminRecipient: string | undefined;
};

class EmailConfigurationError extends Error {
  readonly code = "EMAIL_CONFIGURATION_MISSING";

  constructor() {
    super("El servicio de correo no está configurado.");
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return character;
    }
  });
}

export class EmailService implements PaymentNotifier {
  private transporter: Transporter | undefined;

  constructor(private readonly config: EmailConfig) {}

  private getTransporter(): { transporter: Transporter; from: string } {
    const { host, port: configuredPort, user, pass, from } = this.config;
    const port = Number(configuredPort);
    if (
      !host?.trim() ||
      !configuredPort?.trim() ||
      !Number.isInteger(port) ||
      port < 1 ||
      port > 65535 ||
      !user?.trim() ||
      !pass?.trim() ||
      !from?.trim()
    ) {
      throw new EmailConfigurationError();
    }

    this.transporter ??= nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 30_000,
      auth: { user, pass },
    });

    return { transporter: this.transporter, from };
  }

  async sendEmail(to: string, subject: string, html: string): Promise<void> {
    const { transporter, from } = this.getTransporter();
    await transporter.sendMail({ from, to, subject, html });
  }

  async sendOrderCreated(order: OrderRow): Promise<void> {
    const name = escapeHtml(order.customer_name);
    const orderNumber = escapeHtml(order.order_number);
    const html = `
      <h2>Pedido creado</h2>
      <p>Hola ${name},</p>
      <p>Hemos recibido tu pedido <strong>${orderNumber}</strong>.</p>
      <p>Estado actual: <strong>Pendiente de pago</strong></p>
      <p>Total: $${order.total} COP</p>
    `;

    await this.sendEmail(
      order.customer_email,
      `Pedido creado - ${order.order_number}`,
      html,
    );
  }

  async sendPaymentApproved(order: OrderRow): Promise<void> {
    const name = escapeHtml(order.customer_name);
    const orderNumber = escapeHtml(order.order_number);
    const html = `
      <h2>Pago aprobado</h2>
      <p>Hola ${name},</p>
      <p>Tu pago del pedido <strong>${orderNumber}</strong> fue aprobado.</p>
      <p>Estamos preparando tu envío.</p>
    `;

    await this.sendEmail(
      order.customer_email,
      `Pago confirmado - ${order.order_number}`,
      html,
    );
  }

  async sendOrderShipped(order: OrderRow): Promise<void> {
    const name = escapeHtml(order.customer_name);
    const orderNumber = escapeHtml(order.order_number);
    const { carrier, tracking_number: tracking } = order;
    const html = `
      <h2>Pedido enviado</h2>
      <p>Hola ${name},</p>
      <p>Tu pedido <strong>${orderNumber}</strong> ha sido enviado.</p>
      ${carrier ? `<p>Transportadora: <strong>${escapeHtml(carrier)}</strong></p>` : ""}
      ${tracking ? `<p>Número de guía: <strong>${escapeHtml(tracking)}</strong></p>` : ""}
      <p>Pronto lo recibirás.</p>
    `;

    await this.sendEmail(
      order.customer_email,
      `Pedido enviado - ${order.order_number}`,
      html,
    );
  }
  async sendSaleAlert(order: OrderRow): Promise<void> {
    const to = this.config.adminRecipient?.trim();
    if (!to) return;

    const items = order.items
      .map(
        (item) => `<li>${item.quantity} × ${escapeHtml(item.product_name)}</li>`,
      )
      .join("");
    const destination = [order.shipping_city, order.shipping_department]
      .filter((part) => part !== null)
      .map(escapeHtml)
      .join(", ");
    const html = `
      <h2>Venta nueva</h2>
      <p>Se aprobó el pago del pedido <strong>${escapeHtml(order.order_number)}</strong>.</p>
      ${order.stock_shortage ? "<p><strong>No había inventario suficiente.</strong> Confírmalo con el cliente antes de enviarlo.</p>" : ""}
      <ul>${items}</ul>
      <p>Total: <strong>$${order.total.toLocaleString("es-CO")} COP</strong></p>
      <p>Destino: ${destination}</p>
      <p>Cliente: ${escapeHtml(order.customer_name)}</p>
    `;

    await this.sendEmail(to, `Venta nueva - ${order.order_number}`, html);
  }
}
