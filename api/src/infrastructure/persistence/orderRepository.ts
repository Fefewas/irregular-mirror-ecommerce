import type { SupabaseClient } from "@supabase/supabase-js";
import type { OrderRepository } from "../../application/ports/repositories";
import { BaseRepository } from "./baseRepository";
import type { Database } from "./database.types";
import type {
  OrderPaymentUpdate,
  OrderRow,
  OrderShipment,
  OrderStatus,
  UpdateOrderDetailsInput,
} from "../../domain/order";

export class SupabaseOrderRepository
  extends BaseRepository
  implements OrderRepository
{
  constructor(supabase: SupabaseClient<Database>) {
    super(supabase, "orders");
  }

  async findByOrderNumber(orderNumber: string): Promise<OrderRow | null> {
    const { data, error } = await this.supabase
      .from(this.table)
      .select("*")
      .eq("order_number", orderNumber)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async updatePayment(
    id: string,
    payment: OrderPaymentUpdate,
  ): Promise<OrderRow> {
    return this.update(id, payment);
  }

  async applyWompiPayment(
    orderId: string,
    transactionId: string,
    paymentStatus: string,
  ): Promise<boolean> {
    const { data, error } = await this.supabase.rpc("apply_wompi_payment", {
      p_order_id: orderId,
      p_transaction_id: transactionId,
      p_payment_status: paymentStatus,
    });
    if (error) throw error;
    return data[0]?.applied ?? false;
  }

  async updateStatus(
    id: string,
    status: OrderStatus,
    shipment: OrderShipment,
  ): Promise<OrderRow> {
    return this.update(id, { ...shipment, status });
  }

  async updateDetails(
    id: string,
    details: UpdateOrderDetailsInput,
  ): Promise<OrderRow> {
    return this.update(id, details);
  }
}
