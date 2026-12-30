import type { ProductWithCategory } from "../domain/catalog";
import { DomainError } from "../domain/errors";
import {
  assertCurrentDataPolicy,
  assertExpectedSubtotal,
  assertOrderable,
  DATA_POLICY_VERSION,
  formatOrderNumber,
  priceOrderLines,
  quantitiesByProduct,
  toCents,
  type CreateOrderInput,
  type CreateOrderResult,
  type OrderRow,
  type OrderShipment,
  type OrderStatus,
  type UpdateOrderDetailsInput,
} from "../domain/order";
import { assertExpectedShippingCost } from "../domain/shipping";
import type { OrderRepository, ProductRepository } from "./ports/repositories";
import type { CheckoutProvider } from "./ports/services";
import type { ShippingService } from "./shippingService";

function orderNotFound(): DomainError {
  return new DomainError(404, "ORDER_NOT_FOUND", "Pedido no encontrado.");
}

export class OrderService {
  constructor(
    private readonly orders: OrderRepository,
    private readonly products: ProductRepository,
    private readonly shipping: ShippingService,
    private readonly checkout: CheckoutProvider,
    private readonly randomSuffix: () => string,
  ) {}

  async getAll(): Promise<OrderRow[]> {
    return this.orders.findAll();
  }

  async getById(id: string): Promise<OrderRow> {
    const order = await this.orders.findById(id);
    if (!order) throw orderNotFound();
    return order;
  }

  async create(data: CreateOrderInput): Promise<CreateOrderResult> {
    if (!data.items.length) {
      throw new DomainError(
        400,
        "EMPTY_ORDER",
        "El pedido debe contener al menos un producto.",
      );
    }

    assertCurrentDataPolicy(data.data_policy_version);

    const session = this.checkout.openSession();
    if (!session) {
      throw new DomainError(
        503,
        "PAYMENT_CONFIGURATION_MISSING",
        "El servicio de pagos no está configurado.",
      );
    }

    const quantities = quantitiesByProduct(data.items);
    const productsById = await this.findProducts([...quantities.keys()]);
    assertOrderable(quantities, productsById);
    const { lines, subtotal } = priceOrderLines(data.items, productsById);
    assertExpectedSubtotal(subtotal, data.expected_subtotal);

    const shippingCost = await this.shipping.quoteProducts(
      data.shipping_department,
      quantities,
      productsById,
    );
    assertExpectedShippingCost(shippingCost, data.expected_shipping_cost);
    const total = subtotal + shippingCost;
    const now = new Date();
    const orderNumber = formatOrderNumber(now, this.randomSuffix());

    let order: OrderRow;
    try {
      order = await this.orders.create({
        order_number: orderNumber,
        status: "pendiente",
        payment_status: "pending",
        customer_name: data.customer_name,
        customer_email: data.customer_email,
        customer_phone: data.customer_phone,
        shipping_address: data.shipping_address,
        shipping_city: data.shipping_city,
        shipping_department: data.shipping_department,
        shipping_notes: data.shipping_notes ?? null,
        items: lines,
        subtotal,
        shipping_cost: shippingCost,
        total,
        data_policy_accepted_at: now.toISOString(),
        data_policy_version: DATA_POLICY_VERSION,
      });
    } catch (error) {
      throw new DomainError(
        500,
        "ORDER_PERSISTENCE_FAILED",
        "No fue posible guardar el pedido.",
        error,
      );
    }

    const amountInCents = toCents(total);
    return {
      order,
      wompi: {
        publicKey: session.publicKey,
        currency: "COP",
        amountInCents,
        reference: orderNumber,
        integritySignature: session.sign(orderNumber, amountInCents),
      },
    };
  }

  async updateStatus(
    id: string,
    status: OrderStatus,
    shipment: OrderShipment = {},
  ): Promise<OrderRow> {
    await this.getById(id);
    return this.orders.updateStatus(id, status, shipment);
  }

  async updateDetails(
    id: string,
    details: UpdateOrderDetailsInput,
  ): Promise<OrderRow> {
    await this.getById(id);
    return this.orders.updateDetails(id, details);
  }

  private async findProducts(
    ids: string[],
  ): Promise<Map<string, ProductWithCategory>> {
    try {
      const products = await this.products.findByIds(ids);
      return new Map(products.map((product) => [product.id, product]));
    } catch (error) {
      throw new DomainError(
        500,
        "ORDER_PRODUCT_LOOKUP_FAILED",
        "No fue posible validar los productos del pedido.",
        error,
      );
    }
  }
}
