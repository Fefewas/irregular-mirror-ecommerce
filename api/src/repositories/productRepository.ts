import type {
  ProductFilters,
  ProductInsert,
  ProductWithCategory,
} from "../types/catalog";
import supabase = require("../config/supabase");

class ProductRepository {
  async findById(id: string) {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("id", id)
      .single();
    if (error) throw error;
    return data;
  }

  async create(payload: ProductInsert) {
    const { data, error } = await supabase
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
  ) {
    const { data, error } = await supabase
      .from("products")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw error;
    return data;
  }

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from("products")
      .update({ is_deleted: true })
      .eq("id", id);
    if (error) throw error;
  }

  async findBySlug(slug: string): Promise<ProductWithCategory | null> {
    const { data, error } = await supabase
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
    let query = supabase
      .from("products")
      .select("*, categories(id, name, slug)");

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
    const { data, error } = await supabase
      .from("products")
      .select("*, categories(id, name, slug)")
      .in("id", ids);

    if (error) throw error;
    return data ?? [];
  }
}

export = new ProductRepository();
