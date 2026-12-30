import type {
  CategoryInsert,
  CategoryRow,
  ProductInsert,
  ProductRow,
} from "../../domain/catalog";
import type { OrderInsert, OrderRow, OrderUpdate } from "../../domain/order";
import type {
  ShippingRateRow,
  ShippingSettings,
  ShippingZoneRow,
} from "../../domain/shipping";
import type { PaymentEmailOutboxRow } from "../../domain/paymentEmailOutbox";

export interface Database {
  public: {
    Tables: {
      categories: {
        Row: CategoryRow;
        Insert: CategoryInsert;
        Update: Partial<CategoryInsert>;
        Relationships: [];
      };
      products: {
        Row: ProductRow;
        Insert: ProductInsert;
        Update: Partial<ProductInsert>;
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: OrderRow;
        Insert: OrderInsert;
        Update: OrderUpdate;
        Relationships: [];
      };
      shipping_rates: {
        Row: ShippingRateRow;
        Insert: Pick<ShippingRateRow, "department"> & Partial<ShippingRateRow>;
        Update: Partial<ShippingRateRow>;
        Relationships: [];
      };
      shipping_zones: {
        Row: ShippingZoneRow;
        Insert: ShippingZoneRow;
        Update: Partial<ShippingZoneRow>;
        Relationships: [];
      };
      shipping_settings: {
        Row: ShippingSettings & { id: boolean };
        Insert: Partial<ShippingSettings>;
        Update: Partial<ShippingSettings>;
        Relationships: [];
      };
      payment_email_outbox: {
        Row: PaymentEmailOutboxRow;
        Insert: Pick<
          PaymentEmailOutboxRow,
          "order_id" | "event_type"
        > &
          Partial<PaymentEmailOutboxRow>;
        Update: Partial<PaymentEmailOutboxRow>;
        Relationships: [
          {
            foreignKeyName: "payment_email_outbox_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<never, never>;
    Functions: {
      apply_wompi_payment: {
        Args: {
          p_order_id: string;
          p_transaction_id: string;
          p_payment_status: string;
        };
        Returns: { applied: boolean }[];
      };
      claim_payment_email_outbox: {
        Args: { p_limit: number; p_lease_seconds: number };
        Returns: PaymentEmailOutboxRow[];
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
}
