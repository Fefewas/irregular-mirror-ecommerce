import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import type { OrderInsert, OrderRow, OrderUpdate } from "../../domain/order";

export class BaseRepository {
  protected readonly supabase: SupabaseClient<Database>;
  protected readonly table: "orders";

  constructor(supabase: SupabaseClient<Database>, table: "orders") {
    this.supabase = supabase;
    this.table = table;
  }

  async findAll(): Promise<OrderRow[]> {
    const { data, error } = await this.supabase
      .from(this.table)
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  }

  async findById(id: string): Promise<OrderRow | null> {
    const { data, error } = await this.supabase
      .from(this.table)
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async create(payload: OrderInsert): Promise<OrderRow> {
    const { data, error } = await this.supabase
      .from(this.table)
      .insert(payload)
      .select("*")
      .single();
    if (error) throw error;
    return data;
  }

  async update(id: string, payload: OrderUpdate): Promise<OrderRow> {
    const { data, error } = await this.supabase
      .from(this.table)
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw error;
    return data;
  }
}
