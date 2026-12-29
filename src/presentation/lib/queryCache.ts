/**
 * Tiempo que la tienda reutiliza el catálogo sin volver a pedirlo. Al
 * crear el pedido, la API lo rechaza si cambió el precio o no hay stock. El panel no lo usa, para ver
 * siempre datos al día, ni las tarifas de envío, porque la API rechaza el
 * pedido si la tarifa cambió.
 */
export const PRODUCTS_STALE_MS = 60_000;
export const CATEGORIES_STALE_MS = 5 * 60_000;
