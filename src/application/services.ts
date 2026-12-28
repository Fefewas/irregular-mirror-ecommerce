import type { Cart } from "./cart";
import type { createPlaceOrder } from "./checkout";
import type {
  CategoryGateway,
  OrderGateway,
  ProductGateway,
  SessionStore,
} from "./ports";
import type { createSignIn } from "./signIn";

/** Todo lo que la interfaz puede pedir a la aplicación. */
export type AppServices = {
  products: ProductGateway;
  categories: CategoryGateway;
  orders: OrderGateway;
  cart: Cart;
  session: SessionStore;
  placeOrder: ReturnType<typeof createPlaceOrder>;
  signIn: ReturnType<typeof createSignIn>;
};
