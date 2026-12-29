import type { Product } from "./catalog";

export type CartItem = {
  product_id: string;
  product_name: string;
  price: number;
  quantity: number;
  image_url: string;
  slug: string;
};

export function addItem(
  items: CartItem[],
  product: Product,
  quantity: number,
): CartItem[] {
  if (items.some((item) => item.product_id === product.id)) {
    return items.map((item) =>
      item.product_id === product.id
        ? { ...item, quantity: item.quantity + quantity }
        : item,
    );
  }
  return [
    ...items,
    {
      product_id: product.id,
      product_name: product.name,
      price: product.price,
      quantity,
      image_url: product.images?.[0] || "",
      slug: product.slug,
    },
  ];
}

export function removeItem(items: CartItem[], productId: string): CartItem[] {
  return items.filter((item) => item.product_id !== productId);
}

/** Una cantidad de cero o menos retira el producto. */
export function setItemQuantity(
  items: CartItem[],
  productId: string,
  quantity: number,
): CartItem[] {
  if (quantity <= 0) return removeItem(items, productId);
  return items.map((item) =>
    item.product_id === productId ? { ...item, quantity } : item,
  );
}

/** Pone el precio vigente; lo que ya no está en el catálogo queda igual. */
export function updatePrices(items: CartItem[], products: Product[]): CartItem[] {
  const prices = new Map(products.map(({ id, price }) => [id, price]));
  return items.map((item) => ({
    ...item,
    price: prices.get(item.product_id) ?? item.price,
  }));
}

export function cartTotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}
