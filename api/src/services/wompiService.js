const crypto = require("crypto");
const env = require("../config/env");
const axios = require("axios");
const orderRepository = require("../repositories/orderRepository");
const EmailService = require("./emailService");

class WompiService {
  verifySignature(payload, checksum) {
    const values = payload.signature.properties
      .map((property) => {
        const keys = property.split(".");

        return keys.reduce((obj, key) => obj[key], payload.data);
      })
      .join("");

    const generated = crypto
      .createHash("sha256")
      .update(values + env.wompi.eventsKey)
      .digest("hex");

    return generated === checksum;
  }

  async getTransaction(transactionId) {
    try {
      const response = await axios.get(
        `${wompi.baseUrl}/transactions/${transactionId}`,

        {
          headers: {
            Authorization: `Bearer ${wompi.privateKey}`,
          },
        },
      );

      return response.data.data;
    } catch (error) {
      throw new Error("No fue posible consultar la transacción en Wompi.");
    }
  }

  async processWebhook(payload) {
    const checksum = payload.signature.checksum;

    const valid = this.verifySignature(payload, checksum);

    if (!valid) {
      throw new Error("Firma del webhook inválida.");
    }

    if (payload.event !== "transaction.updated") {
      return;
    }

    const webhookTransaction = payload.data.transaction;

    // Obtener el estado oficial desde Wompi
    const transaction = await this.getTransaction(webhookTransaction.id);

    const order = await orderRepository.findByOrderNumber(
      transaction.reference,
    );

    if (!order) {
      throw new Error(`Pedido ${transaction.reference} no encontrado.`);
    }

    let orderStatus = order.status;
    let paymentStatus = transaction.status.toLowerCase();

    switch (transaction.status) {
      case "APPROVED":
        orderStatus = "pagado";
        break;

      case "DECLINED":
      case "ERROR":
      case "VOIDED":
        orderStatus = "cancelado";
        break;

      case "PENDING":
        orderStatus = "pendiente";
        break;
    }
    if (transaction.status === "APPROVED") {
      orderStatus = "pagado";

      await emailService.sendPaymentApproved(order);
    }
    await orderRepository.updatePayment(order.id, {
      payment_reference: transaction.id,

      payment_status: paymentStatus,

      status: orderStatus,
    });
  }
}

module.exports = new WompiService();
