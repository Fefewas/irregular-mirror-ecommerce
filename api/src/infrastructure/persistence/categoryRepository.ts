import type { CategoryInsert, CategoryRow } from "../../domain/catalog";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CategoryRepository } from "../../application/ports/repositories";
import type { Database } from "./database.types";

export class SupabaseCategoryRepository implements CategoryRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async findAll(): Promise<CategoryRow[]> {
    const { data, error } = await this.supabase
      .from("categories")
      .select("*")
      .not("is_deleted", "is", true);
    if (error) throw error;
    return data;
  }

  async findById(id: string): Promise<CategoryRow | null> {
    const { data, error } = await this.supabase
      .from("categories")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async create(payload: CategoryInsert): Promise<CategoryRow> {
    const { data, error } = await this.supabase
      .from("categories")
      .insert(payload)
      .select("*")
      .single();
    if (error) throw error;
    return data;
  }

  async update(
    id: string,
    payload: Partial<CategoryInsert>,
  ): Promise<CategoryRow> {
    const { data, error } = await this.supabase
      .from("categories")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw error;
    return data;
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.supabase
      .from("categories")
      .update({ is_deleted: true })
      .eq("id", id);
    if (error) throw error;
  }

  async findBySlug(slug: string): Promise<CategoryRow | null> {
    const { data, error } = await this.supabase
      .from("categories")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw error;
    return data;
  }
}
