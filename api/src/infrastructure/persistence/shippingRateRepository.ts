import type { SupabaseClient } from "@supabase/supabase-js";
import type { ShippingRateRepository } from "../../application/ports/repositories";
import type { ShippingRateRow } from "../../domain/shipping";
import type { Database } from "./database.types";

export class SupabaseShippingRateRepository implements ShippingRateRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async findAll(): Promise<ShippingRateRow[]> {
    const { data, error } = await this.supabase
      .from("shipping_rates")
      .select("*");
    if (error) throw error;
    return data;
  }

  async findByDepartment(department: string): Promise<ShippingRateRow | null> {
    const { data, error } = await this.supabase
      .from("shipping_rates")
      .select("*")
      .eq("department", department)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async updateCost(
    department: string,
    cost: number | null,
  ): Promise<ShippingRateRow | null> {
    const { data, error } = await this.supabase
      .from("shipping_rates")
      .update({ cost, updated_at: new Date().toISOString() })
      .eq("department", department)
      .select("*")
      .maybeSingle();
    if (error) throw error;
    return data;
  }
}
