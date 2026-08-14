import React, { useState, useEffect } from "react";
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

const SHAPES = ["orgánico", "geométrico", "oversized", "clásico"];

function slugify(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export default function ProductFormDialog({
  open,
  onOpenChange,
  product,
  categories,
  onSave,
}) {
  const isEdit = Boolean(product);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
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
    stock: "",
    is_featured: false,
    is_active: true,
  });

  useEffect(() => {
    if (product) {
      setForm({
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
        stock: product.stock ?? "",
        is_featured: product.is_featured ?? false,
        is_active: product.is_active ?? true,
      });
    } else {
      setForm({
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
        stock: "",
        is_featured: false,
        is_active: true,
      });
    }
  }, [product, open]);

  const set = (field, value) =>
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "name" && !isEdit) next.slug = slugify(value);
      return next;
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      price: Number(form.price) || 0,
      compare_at_price: form.compare_at_price
        ? Number(form.compare_at_price)
        : undefined,
      weight: form.weight ? Number(form.weight) : undefined,
      stock: Number(form.stock) || 0,
      images: form.images
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    };
    try {
      await onSave(payload);
      onOpenChange(false);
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
              <Select value={form.shape} onValueChange={(v) => set("shape", v)}>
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

          <div>
            <Label>Imágenes (una URL por línea)</Label>
            <Textarea
              value={form.images}
              onChange={(e) => set("images", e.target.value)}
              className="mt-1.5"
              rows={3}
              placeholder="https://..."
            />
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
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              {isEdit ? "Guardar cambios" : "Crear producto"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
