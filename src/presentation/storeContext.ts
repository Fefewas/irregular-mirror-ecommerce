export type StoreOutletContext = {
  openCart: () => void;
  /** Producto en pantalla, para mencionarlo al escribir por WhatsApp. */
  setViewedProduct: (name: string | null) => void;
};
