import type { ShippingDetails } from "../domain/order";
import type { Cart } from "./cart";
import type { OrderGateway, PaymentPage, ProductGateway } from "./ports";

export function createPlaceOrder(
  orders: OrderGateway,
  cart: Cart,
  payments: PaymentPage,
) {
  /**
   * Envía ids y cantidades y lleva al cliente a pagar. El carrito se conserva
   * hasta que el pago quede aprobado.
   */
  return async (details: ShippingDetails): Promise<void> => {
    const { wompi } = await orders.create({
      ...details,
      items: cart.items().map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
      })),
    });
    payments.open(wompi, details);
  };
}

/** Pone en el carrito los precios del catálogo y dice si cambió alguno. */
export function createRefreshCartPrices(products: ProductGateway, cart: Cart) {
  return async (): Promise<boolean> =>
    cart.updatePrices(await products.list({ active: true }));
}
