const nodemailer = require("nodemailer");
const env = require("../config/env");

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: env.email.host,
      port: env.email.port,
      secure: false,
      auth: {
        user: env.email.user,
        pass: env.email.pass,
      },
    });
  }

  async sendEmail(to, subject, html) {
    await this.transporter.sendMail({
      from: env.email.from,
      to,
      subject,
      html,
    });
  }

  async sendOrderCreated(order) {
    const html = `
            <h2>🛒 Pedido creado</h2>
            <p>Hola ${order.customer_name},</p>
            <p>Hemos recibido tu pedido <strong>${order.order_number}</strong>.</p>
            <p>Estado actual: <strong>Pendiente de pago</strong></p>
            <p>Total: $${order.total} COP</p>
        `;

    await this.sendEmail(
      order.customer_email,
      `Pedido creado - ${order.order_number}`,
      html,
    );
  }

  async sendPaymentApproved(order) {
    const html = `
            <h2>💳 Pago aprobado</h2>
            <p>Hola ${order.customer_name},</p>
            <p>Tu pago del pedido <strong>${order.order_number}</strong> fue aprobado.</p>
            <p>Estamos preparando tu envío.</p>
        `;

    await this.sendEmail(
      order.customer_email,
      `Pago confirmado - ${order.order_number}`,
      html,
    );
  }

  async sendOrderShipped(order) {
    const html = `
            <h2>📦 Pedido enviado</h2>
            <p>Hola ${order.customer_name},</p>
            <p>Tu pedido <strong>${order.order_number}</strong> ha sido enviado.</p>
            <p>Pronto lo recibirás.</p>
        `;

    await this.sendEmail(
      order.customer_email,
      `Pedido enviado - ${order.order_number}`,
      html,
    );
  }
}

module.exports = new EmailService();
