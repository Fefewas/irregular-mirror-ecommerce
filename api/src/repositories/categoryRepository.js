const BaseRepository = require("./baseRepository");
const supabase = require("../config/supabase");

class CategoryRepository extends BaseRepository {
  constructor() {
    super(supabase, "categories");
  }

  async findBySlug(slug) {
    const { data, err } = await this.supabase
      .from(this.table)
      .select("*")
      .eq("slug", slug)
      .maybeSingle();
    if (err) throw err;
    return data;
  }
}

module.exports = new CategoryRepository();
