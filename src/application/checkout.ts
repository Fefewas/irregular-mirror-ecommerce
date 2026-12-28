import type { CreateOrderInput, CreateOrderResult } from "../domain/order";
import type { Cart } from "./cart";
import type { OrderGateway } from "./ports";

export type ShippingDetails = Omit<CreateOrderInput, "items">;

export function createPlaceOrder(orders: OrderGateway, cart: Cart) {
  /** Envía ids y cantidades; el carrito solo se vacía si la API acepta. */
  return async (details: ShippingDetails): Promise<CreateOrderResult> => {
    const result = await orders.create({
      ...details,
      items: cart.items().map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
      })),
    });
    cart.clear();
    return result;
  };
}
