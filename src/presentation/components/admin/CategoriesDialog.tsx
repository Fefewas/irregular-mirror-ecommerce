import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FolderTree, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import CategoryFormDialog from "./CategoryFormDialog";
import DeleteConfirmDialog from "./DeleteConfirmDialog";
import { errorMessage } from "../../lib/errorMessage";
import { useServices } from "../../services";
import type { Category, CategoryInput, Product } from "../../../domain/catalog";

type CategoriesDialogProps = {
  categories: Category[];
  products: Product[];
  disabled?: boolean;
};

/** Botón «Categorías» y el diálogo donde se crean, editan y eliminan. */
export default function CategoriesDialog({
  categories,
  products,
  disabled,
}: CategoriesDialogProps) {
  const services = useServices();
  const queryClient = useQueryClient();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Estos diálogos no tienen un DialogTrigger, así que Radix no sabe a qué botón
  // devolver el foco al cerrarlos.
  const opener = useRef<HTMLElement | null>(null);
  const restoreFocus = (event: Event) => {
    event.preventDefault();
    opener.current?.focus();
  };

  const openForm = (category: Category | null, button: HTMLElement) => {
    opener.current = button;
    setEditing(category);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  // Los productos de la tienda incluyen el nombre de su categoría.
  const refresh = () =>
    Promise.all(
      ["categories", "admin-products", "products"].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] }),
      ),
    );

  const handleSave = async (payload: CategoryInput) => {
    try {
      if (editing) {
        await services.categories.update(editing.id, payload);
        toast.success("Categoría actualizada correctamente.");
      } else {
        await services.categories.create(payload);
        toast.success("Categoría creada correctamente.");
      }
      await refresh();
      closeForm();
    } catch (error) {
      console.error("Error guardando categoría:", error);
      toast.error(errorMessage(error, "No se pudo guardar la categoría."));
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await services.categories.remove(deleting.id);
      toast.success("Categoría eliminada correctamente.");
      await refresh();
      setDeleting(null);
    } catch (error) {
      console.error("Error eliminando categoría:", error);
      toast.error(errorMessage(error, "No se pudo eliminar la categoría."));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="rounded-full" disabled={disabled}>
          <FolderTree className="w-4 h-4 mr-1" />
          Categorías
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Categorías</DialogTitle>
          <DialogDescription>
            Agrupan los productos en el catálogo de la tienda.
          </DialogDescription>
        </DialogHeader>

        {categories.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground font-body">
            No hay categorías. Crea la primera.
          </p>
        ) : (
          <ul className="min-w-0 divide-y divide-border">
            {categories.map((category) => {
              const count = products.filter(
                (product) => product.category_id === category.id,
              ).length;
              return (
                <li key={category.id} className="flex items-center gap-3 py-2">
                  {category.image_url ? (
                    <img
                      src={category.image_url}
                      alt=""
                      className="w-10 h-10 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="w-10 h-10 shrink-0 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground/40"
                    >
                      ✦
                    </div>
                  )}

                  <div className="min-w-0 flex-1 font-body">
                    <p className="text-sm font-medium break-words">
                      {category.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {count} {count === 1 ? "producto" : "productos"}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Editar ${category.name}`}
                      onClick={(e) => openForm(category, e.currentTarget)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Eliminar ${category.name}`}
                      className="text-destructive hover:text-destructive"
                      onClick={(e) => {
                        opener.current = e.currentTarget;
                        setDeleting(category);
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <Button
          className="justify-self-start"
          onClick={(e) => openForm(null, e.currentTarget)}
        >
          <Plus className="w-4 h-4 mr-1" />
          Nueva categoría
        </Button>

        <CategoryFormDialog
          open={formOpen}
          onOpenChange={(open) => {
            if (!open) closeForm();
          }}
          category={editing}
          onSave={handleSave}
          onCloseAutoFocus={restoreFocus}
        />

        <DeleteConfirmDialog
          open={Boolean(deleting)}
          onOpenChange={(open) => {
            if (!open) setDeleting(null);
          }}
          title="Eliminar categoría"
          description={`¿Eliminar "${deleting?.name}"? Dejará de mostrarse; sus productos no se eliminan.`}
          loading={deleteLoading}
          onConfirm={handleDelete}
          onCloseAutoFocus={restoreFocus}
        />
      </DialogContent>
    </Dialog>
  );
}
