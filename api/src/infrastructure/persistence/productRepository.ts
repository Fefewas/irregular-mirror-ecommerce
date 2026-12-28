import type {
  ProductFilters,
  ProductInsert,
  ProductWithCategory,
} from "../../domain/catalog";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProductRepository } from "../../application/ports/repositories";
import type { Database } from "./database.types";

export class SupabaseProductRepository implements ProductRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async findById(id: string) {
    const { data, error } = await this.supabase
      .from("products")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async create(payload: ProductInsert) {
    const { data, error } = await this.supabase
      .from("products")
      .insert(payload)
      .select("*")
      .single();
    if (error) throw error;
    return data;
  }

  async update(
    id: string,
    payload: Partial<ProductInsert>,
    expectedStock?: number,
  ) {
    let query = this.supabase.from("products").update(payload).eq("id", id);
    // La condición va en la misma sentencia: no hay hueco entre leer y escribir.
    if (expectedStock !== undefined) query = query.eq("stock", expectedStock);
    const { data, error } = await query.select("*").maybeSingle();
    if (error) throw error;
    return data;
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.supabase
      .from("products")
      .update({ is_deleted: true })
      .eq("id", id);
    if (error) throw error;
  }

  async findBySlug(slug: string): Promise<ProductWithCategory | null> {
    const { data, error } = await this.supabase
      .from("products")
      .select("*, categories(id, name, slug)")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async findWithFilters(
    filters: ProductFilters = {},
  ): Promise<ProductWithCategory[]> {
    // `not is true` conserva también las filas antiguas con is_deleted en null.
    let query = this.supabase
      .from("products")
      .select("*, categories(id, name, slug)")
      .not("is_deleted", "is", true);

    if (filters.category) {
      query = query.eq("category_id", filters.category);
    }

    if (filters.shape) {
      query = query.eq("shape", filters.shape);
    }

    if (filters.active !== undefined) {
      query = query.eq("is_active", filters.active);
    }

    if (filters.featured !== undefined) {
      query = query.eq("is_featured", filters.featured);
    }

    switch (filters.sort) {
      case "price_asc":
        query = query.order("price", { ascending: true });
        break;
      case "price_desc":
        query = query.order("price", { ascending: false });
        break;
      case "newest":
        query = query.order("created_at", { ascending: false });
        break;
      default:
        query = query.order("name", { ascending: true });
        break;
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  async findByIds(ids: string[]): Promise<ProductWithCategory[]> {
    const { data, error } = await this.supabase
      .from("products")
      .select("*, categories(id, name, slug)")
      .in("id", ids);

    if (error) throw error;
    return data ?? [];
  }
}
