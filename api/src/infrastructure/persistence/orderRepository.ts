import BaseRepository = require("./baseRepository");
import supabase = require("../config/supabase");
import type {
  OrderPaymentUpdate,
  OrderRow,
  OrderStatus,
} from "../types/orders";

class OrderRepository extends BaseRepository {
  constructor() {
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

  async updateStatus(id: string, status: OrderStatus): Promise<OrderRow> {
    return this.update(id, { status });
  }
}

export = new OrderRepository();
