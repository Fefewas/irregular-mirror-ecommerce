import type { Cart } from "./cart";
import type { createPlaceOrder, createRefreshCartPrices } from "./checkout";
import type {
  CategoryGateway,
  OrderGateway,
  PaymentGateway,
  ProductGateway,
  SessionStore,
  ShippingGateway,
} from "./ports";
import type { createSignIn } from "./signIn";

/** Todo lo que la interfaz puede pedir a la aplicación. */
export type AppServices = {
  products: ProductGateway;
  categories: CategoryGateway;
  orders: OrderGateway;
  shipping: ShippingGateway;
  payments: PaymentGateway;
  cart: Cart;
  session: SessionStore;
  placeOrder: ReturnType<typeof createPlaceOrder>;
  refreshCartPrices: ReturnType<typeof createRefreshCartPrices>;
  signIn: ReturnType<typeof createSignIn>;
};
