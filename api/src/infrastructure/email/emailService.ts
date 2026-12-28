import nodemailer, { type Transporter } from "nodemailer";
import env = require("../config/env");
import type { OrderRow } from "../types/orders";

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

class EmailService {
  private transporter: Transporter | undefined;

  private getTransporter(): { transporter: Transporter; from: string } {
    const { host, port: configuredPort, user, pass, from } = env.email;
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
    const html = `
      <h2>Pedido enviado</h2>
      <p>Hola ${name},</p>
      <p>Tu pedido <strong>${orderNumber}</strong> ha sido enviado.</p>
      <p>Pronto lo recibirás.</p>
    `;

    await this.sendEmail(
      order.customer_email,
      `Pedido enviado - ${order.order_number}`,
      html,
    );
  }
}

export = new EmailService();
