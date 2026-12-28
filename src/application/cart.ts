import {
  addItem,
  removeItem,
  setItemQuantity,
  type CartItem,
} from "../domain/cart";
import type { Product } from "../domain/catalog";
import type { CartStorage } from "./ports";

export function createCart(storage: CartStorage) {
  return {
    items: (): CartItem[] => storage.load(),
    add: (product: Product, quantity = 1) =>
      storage.save(addItem(storage.load(), product, quantity)),
    setQuantity: (productId: string, quantity: number) =>
      storage.save(setItemQuantity(storage.load(), productId, quantity)),
    remove: (productId: string) =>
      storage.save(removeItem(storage.load(), productId)),
    clear: () => storage.save([]),
    subscribe: (callback: () => void) => storage.subscribe(callback),
  };
}

export type Cart = ReturnType<typeof createCart>;
