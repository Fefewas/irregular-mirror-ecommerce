import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import { Loader2, Plus, Pencil, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

import CategoriesDialog from "../../components/admin/CategoriesDialog";
import ProductFormDialog from "../../components/admin/ProductFormDialog";
import DeleteConfirmDialog from "../../components/admin/DeleteConfirmDialog";

import { formatCOP } from "../../lib/formatCurrency";

import { errorMessage } from "../../lib/errorMessage";
import type { Product, ProductInput } from "../../../domain/catalog";
import { hasPackageData } from "../../../domain/shipping";


import { useServices } from "../../services";

export default function AdminProducts() {
  const services = useServices();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Productos
  const {
    data: products = [],
    isLoading: productsLoading,
    error: productsError,
  } = useQuery({
    queryKey: ["admin-products"],
    queryFn: () => services.products.list(),
  });

  // Categorías
  const {
    data: categories = [],
    isLoading: categoriesLoading,
    error: categoriesError,
  } = useQuery({
    queryKey: ["categories"],
    queryFn: () => services.categories.list(),
  });

  const isLoading = productsLoading || categoriesLoading;
  const error = productsError || categoriesError;

  /*
   * Mapa:
   *
   * category_id -> category.name
   *
   * Esto solamente sirve para mostrar el nombre
   * de la categoría en la tabla.
   */
  const categoryMap = Object.fromEntries(
    categories.map((category) => [category.id, category.name]),
  );

  /*
   * Búsqueda visual.
   *
   * No estamos haciendo una consulta al backend por cada letra.
   * Ya tenemos los productos y solamente filtramos los resultados
   * que se muestran.
   */
  const searchTerm = search.toLowerCase().trim();

  const filtered = products.filter(
    (product) =>
      product.name?.toLowerCase().includes(searchTerm) ||
      product.slug?.toLowerCase().includes(searchTerm),
  );

  /*
   * Crear / editar producto
   */
  const handleSave = async (payload: ProductInput) => {
    try {
      if (editing) {
        await services.products.update(editing.id, payload);
        toast.success("Producto actualizado correctamente.");
      } else {
        await services.products.create(payload);
        toast.success("Producto creado correctamente.");
      }

      /*
       * Actualizamos la información de productos
       * después de la operación.
       */
      await queryClient.invalidateQueries({
        queryKey: ["admin-products"],
      });

      /*
       * También puede haber otras partes del frontend
       * utilizando la query general de productos.
       */
      await queryClient.invalidateQueries({
        queryKey: ["products"],
      });

      setFormOpen(false);
      setEditing(null);
    } catch (error) {
      console.error("Error guardando producto:", error);

      toast.error(errorMessage(error, "No se pudo guardar el producto."));
      // Para que al reabrir se vean los datos actuales (p. ej. el stock tras una venta).
      await queryClient.invalidateQueries({ queryKey: ["admin-products"] });
    }
  };

  /*
   * Eliminar producto
   */
  const handleDelete = async () => {
    if (!deleting) return;

    setDeleteLoading(true);

    try {
      await services.products.remove(deleting.id);

      toast.success("Producto eliminado correctamente.");

      await queryClient.invalidateQueries({
        queryKey: ["admin-products"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["products"],
      });

      setDeleting(null);
    } catch (error) {
      console.error("Error eliminando producto:", error);

      toast.error(errorMessage(error, "No se pudo eliminar el producto."));
    } finally {
      setDeleteLoading(false);
    }
  };

  if (error) {
    return (
      <div className="p-6 lg:p-10 max-w-7xl mx-auto">
        <div className="text-center py-20">
          <p className="font-body text-destructive">
            No se pudieron cargar los productos.
          </p>

          <p className="text-sm text-muted-foreground font-body mt-2">
            Intenta nuevamente más tarde.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-primary">
            Productos
          </h1>

          <p className="text-sm text-muted-foreground font-body mt-1">
            {filtered.length} productos
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <CategoriesDialog
            categories={categories}
            products={products}
            disabled={isLoading}
          />

          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="bg-accent text-accent-foreground hover:bg-accent/90 rounded-full"
          >
            <Plus className="w-4 h-4 mr-1" />
            Nuevo producto
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />

        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar producto..."
          className="pl-9 rounded-xl"
        />
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground font-body">
          {search
            ? "No se encontraron productos."
            : "No hay productos. Crea el primero."}
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm font-body">
              <thead className="bg-secondary/50 text-muted-foreground">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Producto</th>

                  <th className="text-left font-medium px-4 py-3 hidden md:table-cell">
                    Categoría
                  </th>

                  <th className="text-left font-medium px-4 py-3 hidden sm:table-cell">
                    Forma
                  </th>

                  <th className="text-right font-medium px-4 py-3">Precio</th>

                  <th className="text-center font-medium px-4 py-3 hidden sm:table-cell">
                    Stock
                  </th>

                  <th className="text-right font-medium px-4 py-3">Acciones</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filtered.map((product) => (
                  <tr key={product.id} className="hover:bg-secondary/30">
                    {/* Producto */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {product.images?.[0] ? (
                          <img
                            src={product.images[0]}
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover"
                          />
                        ) : (
                          <div aria-hidden="true" className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground/40">
                            ✦
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="font-medium truncate flex items-center gap-2">
                            {product.name}

                            {product.is_featured && (
                              <Badge className="bg-accent/10 text-accent border-0 text-[10px]">
                                Destacado
                              </Badge>
                            )}
                          </p>

                          <p className="text-xs text-muted-foreground truncate">
                            {product.slug}
                          </p>

                          {!hasPackageData(product) && (
                            <p className="text-xs text-destructive">
                              Sin medidas de envío: no se puede comprar
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Categoría */}
                    <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">
                      {(product.category_id && categoryMap[product.category_id]) || "—"}
                    </td>

                    {/* Forma */}
                    <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground capitalize">
                      {product.shape || "—"}
                    </td>

                    {/* Precio */}
                    <td className="px-4 py-3 text-right font-medium">
                      {formatCOP(product.price)}
                    </td>

                    {/* Stock */}
                    <td className="px-4 py-3 hidden sm:table-cell text-center">
                      <span
                        className={
                          product.stock > 0
                            ? "text-foreground"
                            : "text-destructive"
                        }
                      >
                        {product.stock}
                      </span>
                    </td>

                    {/* Acciones */}
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Editar ${product.name}`}
                          onClick={() => {
                            setEditing(product);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Eliminar ${product.name}`}
                          onClick={() => setDeleting(product)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Formulario */}
      <ProductFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);

          if (!open) {
            setEditing(null);
          }
        }}
        product={editing}
        categories={categories}
        onSave={handleSave}
      />

      {/* Confirmación de eliminación */}
      <DeleteConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null);
          }
        }}
        title="Eliminar producto"
        description={`¿Eliminar "${deleting?.name}"? Esta acción no se puede deshacer.`}
        loading={deleteLoading}
        onConfirm={handleDelete}
      />
    </div>
  );
}
