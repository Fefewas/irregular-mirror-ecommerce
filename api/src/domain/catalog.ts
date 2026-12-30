export type ProductShape =
  | "orgánico"
  | "geométrico"
  | "oversized"
  | "clásico";

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  display_order: number;
  is_deleted: boolean;
  created_at: string;
};

export type CategoryInsert = {
  id?: string;
  name: string;
  slug: string;
  description?: string | null;
  image_url?: string | null;
  display_order?: number;
  is_deleted?: boolean;
  created_at?: string;
};

export type ProductRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  short_description: string | null;
  price: number;
  compare_at_price: number | null;
  category_id: string | null;
  images: string[];
  shape: ProductShape | null;
  dimensions: string | null;
  material: string | null;
  weight: number | null;
  /** Caja lista para enviar. Sin las cuatro medidas no se puede cotizar el envío. */
  package_length_cm: number | null;
  package_width_cm: number | null;
  package_height_cm: number | null;
  package_weight_kg: number | null;
  stock: number;
  is_featured: boolean;
  is_active: boolean;
  is_deleted: boolean;
  created_at: string;
};

export type ProductInsert = {
  id?: string;
  name: string;
  slug?: string;
  description?: string | null;
  short_description?: string | null;
  price: number;
  compare_at_price?: number | null;
  category_id?: string | null;
  images?: string[];
  shape?: ProductShape | null;
  dimensions?: string | null;
  material?: string | null;
  weight?: number | null;
  package_length_cm?: number | null;
  package_width_cm?: number | null;
  package_height_cm?: number | null;
  package_weight_kg?: number | null;
  stock?: number;
  is_featured?: boolean;
  is_active?: boolean;
  is_deleted?: boolean;
  created_at?: string;
};

export type ProductUpdate = Partial<ProductInsert> & {
  /** Stock que veía quien edita; obligatorio para cambiar el stock. */
  expected_stock?: number;
};

export interface ProductFilters {
  category?: string;
  shape?: ProductShape;
  sort?: "price_asc" | "price_desc" | "newest";
  featured?: boolean;
  active?: boolean;
}

export interface ProductWithCategory extends ProductRow {
  categories: Pick<CategoryRow, "id" | "name" | "slug"> | null;
}
