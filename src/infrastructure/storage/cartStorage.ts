import type { CartStorage } from "../../application/ports";
import type { CartItem } from "../../domain/cart";

const CART_KEY = "irregular_mirror_cart";
const CART_EVENT = "cart-updated";

export const cartStorage: CartStorage = {
  load() {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  },
  save(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(CART_EVENT));
  },
  subscribe(callback) {
    window.addEventListener(CART_EVENT, callback);
    window.addEventListener("storage", callback);
    return () => {
      window.removeEventListener(CART_EVENT, callback);
      window.removeEventListener("storage", callback);
    };
  },
};
