import type { LoginCredentials, LoginResult } from "../domain/auth";
import type { CartItem } from "../domain/cart";
import type {
  CatalogProduct,
  Category,
  CategoryInput,
  Product,
  ProductFilters,
  ProductInput,
} from "../domain/catalog";
import type {
  CreateOrderInput,
  CreateOrderResult,
  Order,
  OrderDetailsInput,
  OrderShipment,
  OrderStatus,
  ShippingDetails,
} from "../domain/order";
import type {
  ShippingConfig,
  ShippingQuoteInput,
  ShippingRate,
  ShippingSettings,
  ShippingZone,
  ShippingZoneName,
  ShippingZoneTariff,
} from "../domain/shipping";
import type { PaymentResult } from "../domain/payment";

export interface ProductGateway {
  /** Sin `active: true` incluye los inactivos y exige sesión de administrador. */
  list(filters?: ProductFilters): Promise<CatalogProduct[]>;
  /** null si no existe o está inactivo. */
  findBySlug(slug: string): Promise<CatalogProduct | null>;
  create(data: ProductInput): Promise<Product>;
  /** Solo cambia los campos que se envían. */
  update(id: string, data: Partial<ProductInput>): Promise<Product>;
  remove(id: string): Promise<void>;
  /** Sube una imagen y devuelve su URL pública. */
  uploadImage(file: File): Promise<string>;
}

export interface CategoryGateway {
  list(): Promise<Category[]>;
  create(data: CategoryInput): Promise<Category>;
  update(id: string, data: CategoryInput): Promise<Category>;
  remove(id: string): Promise<void>;
}

export interface OrderGateway {
  list(): Promise<Order[]>;
  create(data: CreateOrderInput): Promise<CreateOrderResult>;
  /** Al enviar, la guía se guarda junto con el estado. */
  updateStatus(
    id: string,
    status: OrderStatus,
    shipment?: OrderShipment,
  ): Promise<Order>;
  updateDetails(id: string, details: OrderDetailsInput): Promise<Order>;
}

export interface ShippingGateway {
  list(): Promise<ShippingRate[]>;
  updateDepartmentZone(
    department: string,
    zone: ShippingZoneName | null,
  ): Promise<ShippingRate>;
  /** Costo de envío en pesos. Rechaza con el motivo si no se puede calcular. */
  quote(input: ShippingQuoteInput): Promise<number>;
  getConfig(): Promise<ShippingConfig>;
  updateZone(
    zone: ShippingZoneName,
    tariff: ShippingZoneTariff,
  ): Promise<ShippingZone>;
  updateSettings(settings: ShippingSettings): Promise<ShippingSettings>;
}

export interface PaymentGateway {
  getResult(transactionId: string): Promise<PaymentResult>;
}

/** Página de pago externa: abrirla saca al cliente de la tienda. */
export interface PaymentPage {
  open(payment: CreateOrderResult["wompi"], details: ShippingDetails): void;
}

export interface AuthGateway {
  login(credentials: LoginCredentials): Promise<LoginResult>;
}

export interface SessionStore {
  getToken(): string | null;
  save(token: string): void;
  clear(): void;
  subscribe(callback: () => void): () => void;
}

export interface CartStorage {
  load(): CartItem[];
  save(items: CartItem[]): void;
  subscribe(callback: () => void): () => void;
}
