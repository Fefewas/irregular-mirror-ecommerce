import type { CategoryInsert, CategoryRow } from "../types/catalog";
import supabase = require("../config/supabase");

class CategoryRepository {
  async findAll(): Promise<CategoryRow[]> {
    const { data, error } = await supabase
      .from("categories")
      .select("*");
    if (error) throw error;
    return data;
  }

  async findById(id: string): Promise<CategoryRow> {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("id", id)
      .single();
    if (error) throw error;
    return data;
  }

  async create(payload: CategoryInsert): Promise<CategoryRow> {
    const { data, error } = await supabase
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
    const { data, error } = await supabase
      .from("categories")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw error;
    return data;
  }

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from("categories")
      .update({ is_deleted: true })
      .eq("id", id);
    if (error) throw error;
  }

  async findBySlug(slug: string): Promise<CategoryRow | null> {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw error;
    return data;
  }
}

export = new CategoryRepository();
