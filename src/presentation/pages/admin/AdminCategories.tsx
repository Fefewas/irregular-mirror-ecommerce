import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Loader2, Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import CategoryFormDialog from "../../components/admin/CategoryFormDialog";
import DeleteConfirmDialog from "../../components/admin/DeleteConfirmDialog";


import { errorMessage } from "../../lib/errorMessage";
import type { Category, CategoryInput } from "../../../domain/catalog";

import { useServices } from "../../services";

export default function AdminCategories() {
  const services = useServices();
  const queryClient = useQueryClient();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Categorías
  const {
    data: categories = [],
    isLoading: categoriesLoading,
    error: categoriesError,
  } = useQuery({
    queryKey: ["categories"],
    queryFn: () => services.categories.list(),
  });

  // Productos
  const {
    data: products = [],
    isLoading: productsLoading,
    error: productsError,
  } = useQuery({
    queryKey: ["products"],
    queryFn: () => services.products.list(),
  });

  const isLoading = categoriesLoading || productsLoading;
  const error = categoriesError || productsError;

  // Contar productos por categoría
  const countByCategory = products.reduce<Record<string, number>>((acc, product) => {
    if (product.category_id) {
      acc[product.category_id] = (acc[product.category_id] || 0) + 1;
    }

    return acc;
  }, {});

  // Crear / editar categoría
  const handleSave = async (payload: CategoryInput) => {
    try {
      if (editing) {
        await services.categories.update(editing.id, payload);

        toast.success("Categoría actualizada correctamente.");
      } else {
        await services.categories.create(payload);

        toast.success("Categoría creada correctamente.");
      }

      // Actualizar categorías
      await queryClient.invalidateQueries({
        queryKey: ["categories"],
      });

      setFormOpen(false);
      setEditing(null);
    } catch (error) {
      console.error("Error guardando categoría:", error);

      toast.error(errorMessage(error, "No se pudo guardar la categoría."));
    }
  };

  // Eliminar categoría
  const handleDelete = async () => {
    if (!deleting) return;

    try {
      setDeleteLoading(true);

      await services.categories.remove(deleting.id);

      toast.success("Categoría eliminada correctamente.");

      await queryClient.invalidateQueries({
        queryKey: ["categories"],
      });

      // Por si el backend modificó los category_id
      // de los productos al eliminar la categoría.
      await queryClient.invalidateQueries({
        queryKey: ["products"],
      });

      setDeleting(null);
    } catch (error) {
      console.error("Error eliminando categoría:", error);

      toast.error(errorMessage(error, "No se pudo eliminar la categoría."));
    } finally {
      setDeleteLoading(false);
    }
  };

  if (error) {
    return (
      <div className="p-6 lg:p-10 max-w-5xl mx-auto">
        <div className="text-center py-20">
          <p className="text-destructive font-body">
            No se pudieron cargar las categorías.
          </p>

          <p className="text-sm text-muted-foreground mt-2">{error.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-10 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-primary">
            Categorías
          </h1>

          <p className="text-sm text-muted-foreground font-body mt-1">
            {categories.length} categorías
          </p>
        </div>

        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="bg-accent text-accent-foreground hover:bg-accent/90 rounded-full"
        >
          <Plus className="w-4 h-4 mr-1" />
          Nueva categoría
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : categories.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground font-body">
          No hay categorías. Crea la primera.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((category) => (
            <div
              key={category.id}
              className="rounded-2xl border border-border bg-card p-4 space-y-3"
            >
              {category.image_url ? (
                <img
                  src={category.image_url}
                  alt=""
                  className="w-full h-32 rounded-xl object-cover"
                />
              ) : (
                <div aria-hidden="true" className="w-full h-32 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground/30">
                  <span className="font-display text-3xl">✦</span>
                </div>
              )}

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-medium text-primary truncate">
                    {category.name}
                  </h3>

                  <Badge variant="secondary" className="shrink-0">
                    {countByCategory[category.id] || 0} productos
                  </Badge>
                </div>

                <p className="text-xs text-muted-foreground font-body">
                  /{category.slug}
                </p>

                {category.description && (
                  <p className="text-sm text-muted-foreground font-body line-clamp-2 pt-1">
                    {category.description}
                  </p>
                )}
              </div>

              <div className="flex gap-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 rounded-lg"
                  onClick={() => {
                    setEditing(category);
                    setFormOpen(true);
                  }}
                >
                  <Pencil className="w-3.5 h-3.5 mr-1" />
                  Editar
                </Button>

                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Eliminar ${category.name}`}
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleting(category)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <CategoryFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);

          if (!open) {
            setEditing(null);
          }
        }}
        category={editing}
        onSave={handleSave}
      />

      <DeleteConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null);
          }
        }}
        title="Eliminar categoría"
        description={
          deleting
            ? `¿Eliminar "${deleting.name}"? Dejará de mostrarse; sus productos no se eliminan.`
            : ""
        }
        loading={deleteLoading}
        onConfirm={handleDelete}
      />
    </div>
  );
}
