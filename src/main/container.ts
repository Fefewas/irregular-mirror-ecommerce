/** Raíz de composición: une los puertos con sus implementaciones. */
import { createCart } from "../application/cart";
import { createPlaceOrder, createRefreshCartPrices } from "../application/checkout";
import type { AppServices } from "../application/services";
import { createSignIn } from "../application/signIn";
import { authGateway } from "../infrastructure/http/auth";
import { categoryGateway } from "../infrastructure/http/categories";
import { orderGateway } from "../infrastructure/http/orders";
import { paymentGateway } from "../infrastructure/http/payments";
import { productGateway } from "../infrastructure/http/products";
import { shippingGateway } from "../infrastructure/http/shipping";
import { wompiCheckoutPage } from "../infrastructure/payments/wompiCheckoutPage";
import { cartStorage } from "../infrastructure/storage/cartStorage";
import { sessionStore } from "../infrastructure/storage/session";

const cart = createCart(cartStorage);

export const services: AppServices = {
  products: productGateway,
  categories: categoryGateway,
  orders: orderGateway,
  shipping: shippingGateway,
  payments: paymentGateway,
  cart,
  session: sessionStore,
  placeOrder: createPlaceOrder(orderGateway, cart, wompiCheckoutPage),
  refreshCartPrices: createRefreshCartPrices(productGateway, cart),
  signIn: createSignIn(authGateway, sessionStore),
};
