class BaseRepository {
  constructor(supabase, table) {
    this.supabase = supabase;
    this.table = table;
  }

  async findAll() {
    const { data, err } = await this.supabase.from(this.table).select("");
    if (err) throw err;
    return data;
  }

  async findById(id) {
    const { data, err } = await this.supabase
      .from(this.table)
      .select("*")
      .eq("id", id)
      .single();
    if (err) throw err;
    return data;
  }

  async create(payload) {
    const { data, err } = await this.supabase
      .from(this.table)
      .insert(payload)
      .select()
      .single();
    if (err) throw err;
    return data;
  }

  async update(id, payload) {
    const { data, err } = await this.supabase
      .from(this.table)
      .update(payload)
      .eq("id", id)
      .select()
      .single();
    if (err) throw err
  }

  async delete(id) {
    const { data, err } = await this.supabase
      .from(this.table)
      .update({ is_deleted: true})
      .eq("id", id);
    if (err) throw err;
  }
}

module.exports = BaseRepository;
