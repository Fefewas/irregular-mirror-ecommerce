const BaseRepository = require("./baseRepository");
const supabase = require("../config/supabase");

class ProductRepository extends BaseRepository {
  constructor() {
    super(supabase, "products");
  }

  async findBySlug(slug) {
    const { data, err } = await this.supabase
      .from(this.table)
      .select(`*, categories(id,name,slug)`)
      .eq("slug", slug)
      .maybeSingle();
    if (err) throw err;
    return data;
  }

  async findWithFilters(filters = {}) {
    let query = this.supabase
      .from(this.table)
      .select(`*, categories(id, name, slug)`);

    // Filtros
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

    // Ordenamiento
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

  async findByIds(ids) {
    console.log("IDS BUSCADOS:", ids);

    const { data, error } = await this.supabase
      .from(this.table)
      .select(`*, categories(id, name, slug)`)
      .in("id", ids);

    console.log("PRODUCT DATA:", data);
    console.log("PRODUCT ERROR:", error);

    if (error) throw error;

    return data || [];
  }
}

module.exports = new ProductRepository();
