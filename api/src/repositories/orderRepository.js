const BaseRepository = require("./baseRepository");
const supabase = require("../config/supabase");

class OrderRepository extends BaseRepository {
  constructor() {
    super(supabase, "orders");
  }

  async findByOrderNumber(orderNumber) {
    const { data, err } = await this.supabase
      .from(this.table)
      .select("*")
      .eq("order_number", orderNumber)
      .single();
    if (err) throw err;
    return data;
  }

  async updatePayment(id, payment) {
    if (
      order.payment_reference === transaction.id &&
      order.payment_status === paymentStatus &&
      order.status === orderStatus
    )
      return;

    const { data, err } = await this.supabase
      .from(this.table)
      .update(payment)
      .eq("id", id)
      .select()
      .single();
    if (err) throw err;
    return data;
  }

  async updateStatus(id, status) {
    const { data, err } = await this.supabase(this.table)
      .update({ status })
      .eq("ed", id)
      .select()
      .single();
    if (err) throw err;
    return data;
  }
}

module.exports = new OrderRepository();
