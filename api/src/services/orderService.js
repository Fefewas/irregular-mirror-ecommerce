const crypto = require("crypto");

const orderRepository = require("../repositories/orderRepository");
const productRepository = require("../repositories/productRepository");

const env = require("../config/env");

class OrderService {
  async getAll() {
    return await orderRepository.findAll();
  }

  async getById(id) {
    const order = await orderRepository.findById(id);

    if (!order) {
      throw new Error("Pedido no encontrado.");
    }

    return order;
  }

  async create(data) {
    if (!data.items || !Array.isArray(data.items) || data.items.length === 0) {
      throw new Error("El pedido debe contener al menos un producto.");
    }

    const productIds = data.items.map((item) => item.product_id);

    const products = await productRepository.findByIds(productIds);

    const productsMap = new Map(
      products.map((product) => [product.id, product]),
    );

    let subtotal = 0;

    const items = [];

    for (const item of data.items) {
      const product = productsMap.get(item.product_id);

      if (!product) {
        throw new Error(`Producto no encontrado (${item.product_id}).`);
      }

      if (!product.is_active) {
        throw new Error(`${product.name} no está disponible.`);
      }

      if (product.stock < item.quantity) {
        throw new Error(`Stock insuficiente para ${product.name}.`);
      }

      const totalItem = product.price * item.quantity;

      subtotal += totalItem;

      items.push({
        product_id: product.id,
        product_name: product.name,
        quantity: item.quantity,
        price: product.price,
        image_url: product.images?.[0] || null,
      });
    }

    const shippingCost = data.shipping_cost || 0;

    const total = subtotal + shippingCost;

    const orderNumber = this.generateOrderNumber();

    const order = await orderRepository.create({
      order_number: orderNumber,

      status: "pendiente",

      payment_status: "pending",

      customer_name: data.customer_name,

      customer_email: data.customer_email,

      customer_phone: data.customer_phone,

      shipping_address: data.shipping_address,

      shipping_city: data.shipping_city,

      shipping_department: data.shipping_department,

      shipping_notes: data.shipping_notes,

      items,

      subtotal,

      shipping_cost: shippingCost,

      total,
    });

    const amountInCents = Math.round(total * 100);

    const integritySignature = this.generateIntegritySignature(
      orderNumber,
      amountInCents,
    );

    return {
      order,

      wompi: {
        publicKey: env.wompi.publicKey,

        currency: "COP",

        amountInCents,

        reference: orderNumber,

        integritySignature,
      },
    };
  }

  async updateStatus(id, status) {
    const order = await orderRepository.findById(id);

    if (!order) {
      throw new Error("Pedido no encontrado.");
    }

    return await orderRepository.updateStatus(id, status);
  }

  generateOrderNumber() {
    const date = new Date();

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, "0");

    const day = String(date.getDate()).padStart(2, "0");

    const random = crypto.randomBytes(3).toString("hex").toUpperCase();

    return `IM-${year}${month}${day}-${random}`;
  }

  generateIntegritySignature(reference, amountInCents) {
    return crypto
      .createHash("sha256")
      .update(`${reference}${amountInCents}COP${env.wompi.integrityKey}`)
      .digest("hex");
  }
}

module.exports = new OrderService();
