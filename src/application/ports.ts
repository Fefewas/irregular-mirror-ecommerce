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
  OrderStatus,
} from "../domain/order";

export interface ProductGateway {
  list(filters?: ProductFilters): Promise<CatalogProduct[]>;
  create(data: ProductInput): Promise<Product>;
  update(id: string, data: ProductInput): Promise<Product>;
  remove(id: string): Promise<void>;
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
  updateStatus(id: string, status: OrderStatus): Promise<Order>;
}

export interface AuthGateway {
  login(credentials: LoginCredentials): Promise<LoginResult>;
}

export interface SessionStore {
  getToken(): string | null;
  save(token: string): void;
  subscribe(callback: () => void): () => void;
}

export interface CartStorage {
  load(): CartItem[];
  save(items: CartItem[]): void;
  subscribe(callback: () => void): () => void;
}
