import type { ShippingDetails } from "../domain/order";
import type { Cart } from "./cart";
import type { OrderGateway, PaymentPage } from "./ports";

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
