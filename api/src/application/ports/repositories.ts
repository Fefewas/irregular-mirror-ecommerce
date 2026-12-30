import type {
  CategoryInsert,
  CategoryRow,
  ProductFilters,
  ProductInsert,
  ProductRow,
  ProductWithCategory,
} from "../../domain/catalog";
import type {
  OrderInsert,
  OrderRow,
  OrderShipment,
  OrderStatus,
  UpdateOrderDetailsInput,
} from "../../domain/order";
import type {
  ShippingRateRow,
  ShippingSettings,
  ShippingZoneName,
  ShippingZoneRow,
  UpdateShippingZoneInput,
} from "../../domain/shipping";
import type { PaymentEmailOutboxRow } from "../../domain/paymentEmailOutbox";

export interface ProductRepository {
  findById(id: string): Promise<ProductRow | null>;
  findBySlug(slug: string): Promise<ProductWithCategory | null>;
  findByIds(ids: string[]): Promise<ProductWithCategory[]>;
  findWithFilters(filters: ProductFilters): Promise<ProductWithCategory[]>;
  create(data: ProductInsert): Promise<ProductRow>;
  /** Devuelve null si se pidió `expectedStock` y el stock ya es otro. */
  update(
    id: string,
    data: Partial<ProductInsert>,
    expectedStock?: number,
  ): Promise<ProductRow | null>;
  delete(id: string): Promise<void>;
}

export interface CategoryRepository {
  findAll(): Promise<CategoryRow[]>;
  findById(id: string): Promise<CategoryRow | null>;
  findBySlug(slug: string): Promise<CategoryRow | null>;
  create(data: CategoryInsert): Promise<CategoryRow>;
  update(id: string, data: Partial<CategoryInsert>): Promise<CategoryRow>;
  delete(id: string): Promise<void>;
}

export interface OrderRepository {
  findAll(): Promise<OrderRow[]>;
  findById(id: string): Promise<OrderRow | null>;
  findByOrderNumber(orderNumber: string): Promise<OrderRow | null>;
  create(data: OrderInsert): Promise<OrderRow>;
  /** Guarda el estado y el despacho en una sola escritura. */
  updateStatus(
    id: string,
    status: OrderStatus,
    shipment: OrderShipment,
  ): Promise<OrderRow>;
  updateDetails(id: string, details: UpdateOrderDetailsInput): Promise<OrderRow>;
  applyWompiPayment(
    orderId: string,
    transactionId: string,
    paymentStatus: string,
  ): Promise<boolean>;
}

export interface ShippingRepository {
  findAll(): Promise<ShippingRateRow[]>;
  findByDepartment(department: string): Promise<ShippingRateRow | null>;
  /** Devuelve null si el departamento no existe. */
  updateDepartmentZone(
    department: string,
    zone: ShippingZoneName | null,
  ): Promise<ShippingRateRow | null>;
  findZones(): Promise<ShippingZoneRow[]>;
  updateZone(
    zone: ShippingZoneName,
    data: UpdateShippingZoneInput,
  ): Promise<ShippingZoneRow>;
  findSettings(): Promise<ShippingSettings>;
  updateSettings(data: ShippingSettings): Promise<ShippingSettings>;
}

export interface PaymentEmailOutboxRepository {
  claimPending(
    limit: number,
    leaseSeconds: number,
  ): Promise<PaymentEmailOutboxRow[]>;
  markSent(id: string): Promise<void>;
  /** Borra un aviso que ya no corresponde, para que pueda volver a crearse. */
  discard(id: string): Promise<void>;
  scheduleRetry(event: PaymentEmailOutboxRow): Promise<void>;
}
