// Entidades del catálogo. Deben mantenerse alineadas con api/src/domain/.

export type ProductShape = "orgánico" | "geométrico" | "oversized" | "clásico";

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  display_order: number;
  is_deleted: boolean;
  created_at: string;
};

export type CategoryInput = {
  name: string;
  slug: string;
  description?: string;
  image_url?: string;
  display_order?: number;
};

export type Product = {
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
  /** Caja lista para enviar; ver hasPackageData en shipping.ts. */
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

export type CatalogProduct = Product & {
  categories: Pick<Category, "id" | "name" | "slug"> | null;
};

export type ProductInput = {
  name: string;
  slug?: string;
  description?: string;
  short_description?: string;
  price: number;
  compare_at_price?: number | null;
  category_id?: string | null;
  images?: string[];
  shape?: ProductShape;
  dimensions?: string;
  material?: string;
  weight?: number | null;
  package_length_cm?: number | null;
  package_width_cm?: number | null;
  package_height_cm?: number | null;
  package_weight_kg?: number | null;
  stock?: number;
  /** Al editar: stock que se estaba viendo, para no pisar ventas recientes. */
  expected_stock?: number;
  is_featured?: boolean;
  is_active?: boolean;
};

export type ProductSort = "price_asc" | "price_desc" | "newest";

export type ProductFilters = {
  category?: string;
  shape?: ProductShape;
  sort?: ProductSort;
  featured?: boolean;
  active?: boolean;
};
