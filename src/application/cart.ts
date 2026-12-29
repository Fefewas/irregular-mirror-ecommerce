import {
  addItem,
  removeItem,
  setItemQuantity,
  updatePrices,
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
    /** Devuelve si cambió algún precio. */
    updatePrices: (products: Product[]): boolean => {
      const before = storage.load();
      const after = updatePrices(before, products);
      const changed = after.some((item, i) => item.price !== before[i].price);
      if (changed) storage.save(after);
      return changed;
    },
    clear: () => storage.save([]),
    subscribe: (callback: () => void) => storage.subscribe(callback),
  };
}

export type Cart = ReturnType<typeof createCart>;
