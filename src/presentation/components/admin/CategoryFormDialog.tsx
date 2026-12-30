import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Loader2 } from "lucide-react";
import { useDraft } from "../../hooks/useDraft";
import { slugify } from "../../../domain/slugify";
import type { Category, CategoryInput } from "../../../domain/catalog";

type CategoryForm = {
  name: string;
  slug: string;
  description: string;
  image_url: string;
  display_order: number | string;
};

type CategoryFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
  onSave: (payload: CategoryInput) => Promise<void>;
  onCloseAutoFocus?: (event: Event) => void;
};

function toForm(category: Category | null): CategoryForm {
  if (!category) {
    return {
      name: "",
      slug: "",
      description: "",
      image_url: "",
      display_order: 0,
    };
  }
  return {
    name: category.name || "",
    slug: category.slug || "",
    description: category.description || "",
    image_url: category.image_url || "",
    display_order: category.display_order ?? 0,
  };
}

export default function CategoryFormDialog({
  open,
  onOpenChange,
  category,
  onSave,
  onCloseAutoFocus,
}: CategoryFormDialogProps) {
  const isEdit = Boolean(category);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useDraft(category, open, toForm);

  const set = <K extends keyof CategoryForm>(
    field: K,
    value: CategoryForm[K],
  ) => {
    setForm((prev) => {
      const next = {
        ...prev,
        [field]: value,
      };

      if (field === "name" && !isEdit) {
        next.slug = slugify(String(value));
      }

      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setSaving(true);

    try {
      await onSave({
        ...form,
        display_order: Number(form.display_order) || 0,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {isEdit ? "Editar categoría" : "Nueva categoría"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="category-name">Nombre *</Label>

            <Input
              id="category-name"
              required
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              className="mt-1.5"
            />
          </div>

          <div>
            <Label htmlFor="category-slug">Dirección en la tienda (slug) *</Label>

            <Input
              id="category-slug"
              required
              value={form.slug}
              onChange={(e) => set("slug", e.target.value)}
              className="mt-1.5"
            />
          </div>

          <div>
            <Label htmlFor="category-description">Descripción</Label>

            <Textarea
              id="category-description"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              className="mt-1.5"
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="category-image-url">URL de imagen</Label>

            <Input
              id="category-image-url"
              value={form.image_url}
              onChange={(e) => set("image_url", e.target.value)}
              className="mt-1.5"
              placeholder="https://..."
            />
          </div>

          <div>
            <Label htmlFor="category-display-order">Orden de visualización</Label>

            <Input
              id="category-display-order"
              type="number"
              min="0"
              value={form.display_order}
              onChange={(e) => set("display_order", e.target.value)}
              className="mt-1.5"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancelar
            </Button>

            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}

              {isEdit ? "Guardar cambios" : "Crear categoría"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
