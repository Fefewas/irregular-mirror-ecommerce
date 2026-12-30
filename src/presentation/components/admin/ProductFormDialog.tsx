import React, { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Switch } from "../ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Loader2 } from "lucide-react";
import { useDraft } from "../../hooks/useDraft";
import { slugify } from "../../../domain/slugify";
import { errorMessage } from "../../lib/errorMessage";
import { useServices } from "../../services";
import type { Category, Product, ProductInput, ProductShape } from "../../../domain/catalog";

const SHAPES: ProductShape[] = [
  "orgánico",
  "geométrico",
  "oversized",
  "clásico",
];

/** Caja lista para enviar: con esto y el destino se calcula el envío. */
const PACKAGE_FIELDS = [
  { key: "package_length_cm", label: "Largo (cm)" },
  { key: "package_width_cm", label: "Ancho (cm)" },
  { key: "package_height_cm", label: "Alto (cm)" },
  { key: "package_weight_kg", label: "Peso con empaque (kg)" },
] as const;

type PackageForm = Record<(typeof PACKAGE_FIELDS)[number]["key"], string>;

type ProductForm = PackageForm & {
  name: string;
  slug: string;
  short_description: string;
  description: string;
  price: number | string;
  compare_at_price: number | string;
  category_id: string;
  images: string;
  shape: ProductShape;
  dimensions: string;
  material: string;
  weight: number | string;
  stock: number | string;
  is_featured: boolean;
  is_active: boolean;
};

type ProductFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  categories: Category[];
  onSave: (payload: ProductInput) => Promise<void>;
};

function toForm(product: Product | null): ProductForm {
  if (!product) {
    return {
      name: "",
      slug: "",
      short_description: "",
      description: "",
      price: "",
      compare_at_price: "",
      category_id: "",
      images: "",
      shape: "orgánico",
      dimensions: "",
      material: "",
      weight: "",
      package_length_cm: "",
      package_width_cm: "",
      package_height_cm: "",
      package_weight_kg: "",
      stock: "",
      is_featured: false,
      is_active: true,
    };
  }
  return {
    name: product.name || "",
    slug: product.slug || "",
    short_description: product.short_description || "",
    description: product.description || "",
    price: product.price ?? "",
    compare_at_price: product.compare_at_price ?? "",
    category_id: product.category_id || "",
    images: (product.images || []).join("\n"),
    shape: product.shape || "orgánico",
    dimensions: product.dimensions || "",
    material: product.material || "",
    weight: product.weight ?? "",
    package_length_cm: String(product.package_length_cm ?? ""),
    package_width_cm: String(product.package_width_cm ?? ""),
    package_height_cm: String(product.package_height_cm ?? ""),
    package_weight_kg: String(product.package_weight_kg ?? ""),
    stock: product.stock ?? "",
    is_featured: product.is_featured ?? false,
    is_active: product.is_active ?? true,
  };
}

export default function ProductFormDialog({
  open,
  onOpenChange,
  product,
  categories,
  onSave,
}: ProductFormDialogProps) {
  const isEdit = Boolean(product);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useDraft(product, open, toForm);
  const { products } = useServices();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  // Cambia al abrir, cerrar o cambiar de producto: una subida que termine tarde
  // no debe caer en otro formulario.
  const draftId = useRef(0);
  useEffect(
    () => () => {
      draftId.current += 1;
      setUploading(false);
      setUploadError("");
    },
    [product, open],
  );

  const handleFiles = async (input: HTMLInputElement) => {
    const files = Array.from(input.files ?? []);
    input.value = ""; // permite volver a elegir el mismo archivo
    if (!files.length) return;
    const draft = draftId.current;
    setUploading(true);
    setUploadError("");
    for (const file of files) {
      try {
        const url = await products.uploadImage(file);
        if (draft !== draftId.current) return;
        setForm((prev) => ({
          ...prev,
          images: [prev.images.trim(), url].filter(Boolean).join("\n"),
        }));
      } catch (error) {
        if (draft !== draftId.current) return;
        setUploadError(
          `${file.name}: ${errorMessage(error, "No se pudo subir la imagen.")}`,
        );
      }
    }
    setUploading(false);
  };

  const set = <K extends keyof ProductForm>(field: K, value: ProductForm[K]) =>
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "name" && !isEdit) next.slug = slugify(String(value));
      return next;
    });

  // Una caja a medias no sirve para cotizar: van las cuatro medidas o ninguna.
  const packageStarted = PACKAGE_FIELDS.some(({ key }) => form[key] !== "");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    const payload: ProductInput = {
      ...form,
      category_id: form.category_id || null,
      price: Number(form.price) || 0,
      compare_at_price: form.compare_at_price
        ? Number(form.compare_at_price)
        : null,
      weight: form.weight ? Number(form.weight) : null,
      package_length_cm: Number(form.package_length_cm) || null,
      package_width_cm: Number(form.package_width_cm) || null,
      package_height_cm: Number(form.package_height_cm) || null,
      package_weight_kg: Number(form.package_weight_kg) || null,
      stock: Number(form.stock) || 0,
      images: form.images
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    };
    // Al editar, el stock solo viaja si se cambió.
    if (product) {
      if (payload.stock === product.stock) delete payload.stock;
      else payload.expected_stock = product.stock;
    }
    try {
      await onSave(payload);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {isEdit ? "Editar producto" : "Nuevo producto"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label>Nombre *</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label>Slug *</Label>
              <Input
                required
                value={form.slug}
                onChange={(e) => set("slug", e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>

          <div>
            <Label>Descripción corta</Label>
            <Input
              value={form.short_description}
              onChange={(e) => set("short_description", e.target.value)}
              className="mt-1.5"
              maxLength={120}
            />
          </div>

          <div>
            <Label>Descripción detallada</Label>
            <Textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              className="mt-1.5"
              rows={4}
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <Label>Precio (COP) *</Label>
              <Input
                required
                type="number"
                min="0"
                value={form.price}
                onChange={(e) => set("price", e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label>Precio anterior</Label>
              <Input
                type="number"
                min="0"
                value={form.compare_at_price}
                onChange={(e) => set("compare_at_price", e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label>Stock</Label>
              <Input
                type="number"
                min="0"
                value={form.stock}
                onChange={(e) => set("stock", e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label>Categoría</Label>
              <Select
                value={form.category_id}
                onValueChange={(v) => set("category_id", v)}
              >
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Sin categoría" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Forma</Label>
              <Select value={form.shape} onValueChange={(v) => set("shape", v as ProductShape)}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SHAPES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <Label>Dimensiones</Label>
              <Input
                value={form.dimensions}
                onChange={(e) => set("dimensions", e.target.value)}
                className="mt-1.5"
                placeholder="80cm x 60cm"
              />
            </div>
            <div>
              <Label>Material</Label>
              <Input
                value={form.material}
                onChange={(e) => set("material", e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label>Peso (kg)</Label>
              <Input
                type="number"
                min="0"
                step="0.1"
                value={form.weight}
                onChange={(e) => set("weight", e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>

          <fieldset aria-describedby="product-package-help">
            <legend className="text-sm font-medium">Caja para envío</legend>
            <p
              id="product-package-help"
              className="mt-1 text-xs text-muted-foreground"
            >
              Medidas del espejo ya empacado. Sin ellas no se puede calcular el
              envío ni comprar el producto en línea.
            </p>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 items-end gap-4">
              {PACKAGE_FIELDS.map(({ key, label }) => (
                <div key={key}>
                  <Label htmlFor={key}>{label}</Label>
                  <Input
                    id={key}
                    type="number"
                    min="0.1"
                    step="0.1"
                    required={packageStarted}
                    value={form[key]}
                    onChange={(e) => set(key, e.target.value)}
                    className="mt-1.5"
                  />
                </div>
              ))}
            </div>
          </fieldset>

          <div>
            <Label htmlFor="product-images">Imágenes (una URL por línea)</Label>
            <Textarea
              id="product-images"
              value={form.images}
              onChange={(e) => set("images", e.target.value)}
              className="mt-1.5"
              rows={3}
              placeholder="https://..."
            />
            <Label htmlFor="product-image-files" className="mt-3 block">
              Subir imágenes
            </Label>
            <Input
              id="product-image-files"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={uploading}
              onChange={(e) => void handleFiles(e.target)}
              aria-describedby="product-image-help"
              className="mt-1.5"
            />
            <p id="product-image-help" className="mt-1 text-xs text-muted-foreground">
              JPEG, PNG o WebP, máximo 5 MB cada una. Guarda el producto para
              conservarlas.
            </p>
            {uploading && (
              <p role="status" className="mt-1 text-xs text-muted-foreground">
                Subiendo…
              </p>
            )}
            {uploadError && (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {uploadError}
              </p>
            )}
          </div>

          <div className="flex items-center gap-6 pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <Switch
                checked={form.is_featured}
                onCheckedChange={(v) => set("is_featured", v)}
              />
              <span className="text-sm font-body">Destacado</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <Switch
                checked={form.is_active}
                onCheckedChange={(v) => set("is_active", v)}
              />
              <span className="text-sm font-body">Activo</span>
            </label>
          </div>

          <DialogFooter className="pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving || uploading}>
              {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              {isEdit ? "Guardar cambios" : "Crear producto"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
