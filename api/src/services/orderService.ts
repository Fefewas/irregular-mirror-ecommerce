import { createHash, randomBytes } from "node:crypto";
import env = require("../config/env");
import orderRepository = require("../repositories/orderRepository");
import productRepository = require("../repositories/productRepository");
import type { ProductWithCategory } from "../types/catalog";
import type {
  CreateOrderInput,
  CreateOrderResult,
  OrderInsert,
  OrderRow,
  OrderStatus,
} from "../types/orders";

class OrderServiceError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

class OrderPersistenceError extends Error {
  readonly status = 500;
  readonly code = "ORDER_PERSISTENCE_FAILED";

  constructor(cause: unknown) {
    super("No fue posible guardar el pedido.", { cause });
  }
}

class OrderProductLookupError extends Error {
  readonly status = 500;
  readonly code = "ORDER_PRODUCT_LOOKUP_FAILED";

  constructor(cause: unknown) {
    super("No fue posible validar los productos del pedido.", { cause });
  }
}

class OrderService {
  async getAll(): Promise<OrderRow[]> {
    return orderRepository.findAll();
  }

  async getById(id: string): Promise<OrderRow> {
    const order = await orderRepository.findById(id);
    if (!order) {
      throw new OrderServiceError(404, "ORDER_NOT_FOUND", "Pedido no encontrado.");
    }
    return order;
  }

  async create(data: CreateOrderInput): Promise<CreateOrderResult> {
    if (!data.items.length) {
      throw new OrderServiceError(
        400,
        "EMPTY_ORDER",
        "El pedido debe contener al menos un producto.",
      );
    }

    const publicKey = env.wompi.publicKey?.trim();
    const integrityKey = env.wompi.integrityKey?.trim();
    if (!publicKey || !integrityKey) {
      throw new OrderServiceError(
        503,
        "PAYMENT_CONFIGURATION_MISSING",
        "El servicio de pagos no está configurado.",
      );
    }

    const quantitiesByProduct = new Map<string, number>();
    for (const item of data.items) {
      quantitiesByProduct.set(
        item.product_id,
        (quantitiesByProduct.get(item.product_id) ?? 0) + item.quantity,
      );
    }

    let products: ProductWithCategory[];
    try {
      products = await productRepository.findByIds([
        ...quantitiesByProduct.keys(),
      ]);
    } catch (error) {
      throw new OrderProductLookupError(error);
    }
    const productsById = new Map(products.map((product) => [product.id, product]));

    for (const [productId, quantity] of quantitiesByProduct) {
      const product = productsById.get(productId);
      if (!product) {
        throw new OrderServiceError(
          404,
          "PRODUCT_NOT_FOUND",
          "Uno de los productos del pedido ya no existe.",
        );
      }
      if (!product.is_active || product.is_deleted) {
        throw new OrderServiceError(
          409,
          "PRODUCT_UNAVAILABLE",
          `${product.name} no está disponible.`,
        );
      }
      if (product.stock < quantity) {
        throw new OrderServiceError(
          409,
          "INSUFFICIENT_STOCK",
          `Stock insuficiente para ${product.name}.`,
        );
      }
    }

    let subtotal = 0;
    const items = data.items.map((item) => {
      const product = productsById.get(item.product_id);
      if (!product) {
        throw new OrderServiceError(
          404,
          "PRODUCT_NOT_FOUND",
          "Uno de los productos del pedido ya no existe.",
        );
      }

      subtotal += product.price * item.quantity;
      return {
        product_id: product.id,
        product_name: product.name,
        quantity: item.quantity,
        price: product.price,
        image_url: product.images[0] ?? null,
      };
    });

    const shippingCost = 0;
    const total = subtotal + shippingCost;
    const orderNumber = this.generateOrderNumber();
    const orderPayload: OrderInsert = {
      order_number: orderNumber,
      status: "pendiente",
      payment_status: "pending",
      customer_name: data.customer_name,
      customer_email: data.customer_email,
      customer_phone: data.customer_phone,
      shipping_address: data.shipping_address,
      shipping_city: data.shipping_city,
      shipping_department: data.shipping_department ?? null,
      shipping_notes: data.shipping_notes ?? null,
      items,
      subtotal,
      shipping_cost: shippingCost,
      total,
    };
    let order: OrderRow;
    try {
      order = await orderRepository.create(orderPayload);
    } catch (error) {
      throw new OrderPersistenceError(error);
    }
    const amountInCents = Math.round(total * 100);
    const integritySignature = this.generateIntegritySignature(
      orderNumber,
      amountInCents,
      integrityKey,
    );

    return {
      order,
      wompi: {
        publicKey,
        currency: "COP",
        amountInCents,
        reference: orderNumber,
        integritySignature,
      },
    };
  }

  async updateStatus(id: string, status: OrderStatus): Promise<OrderRow> {
    const order = await orderRepository.findById(id);
    if (!order) {
      throw new OrderServiceError(404, "ORDER_NOT_FOUND", "Pedido no encontrado.");
    }
    return orderRepository.updateStatus(id, status);
  }

  generateOrderNumber(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const random = randomBytes(3).toString("hex").toUpperCase();
    return `IM-${year}${month}${day}-${random}`;
  }

  private generateIntegritySignature(
    reference: string,
    amountInCents: number,
    integrityKey: string,
  ): string {
    return createHash("sha256")
      .update(`${reference}${amountInCents}COP${integrityKey}`)
      .digest("hex");
  }
}

export = new OrderService();
