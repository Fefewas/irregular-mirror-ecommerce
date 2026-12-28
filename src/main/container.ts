/** Raíz de composición: une los puertos con sus implementaciones. */
import { createCart } from "../application/cart";
import { createPlaceOrder } from "../application/checkout";
import type { AppServices } from "../application/services";
import { createSignIn } from "../application/signIn";
import { authGateway } from "../infrastructure/http/auth";
import { categoryGateway } from "../infrastructure/http/categories";
import { orderGateway } from "../infrastructure/http/orders";
import { productGateway } from "../infrastructure/http/products";
import { cartStorage } from "../infrastructure/storage/cartStorage";
import { sessionStore } from "../infrastructure/storage/session";

const cart = createCart(cartStorage);

export const services: AppServices = {
  products: productGateway,
  categories: categoryGateway,
  orders: orderGateway,
  cart,
  session: sessionStore,
  placeOrder: createPlaceOrder(orderGateway, cart),
  signIn: createSignIn(authGateway, sessionStore),
};
