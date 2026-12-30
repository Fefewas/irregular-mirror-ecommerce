import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import { Label } from "../../components/ui/label";
import { Switch } from "../../components/ui/switch";
import { Copy, Loader2, Plus, Pencil, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

import CategoriesDialog from "../../components/admin/CategoriesDialog";
import FilterButton from "../../components/admin/FilterButton";
import ProductFormDialog from "../../components/admin/ProductFormDialog";
import ConfirmDialog from "../../components/admin/ConfirmDialog";

import { useRowFocus } from "../../hooks/useRowFocus";
import { formatCOP } from "../../lib/formatCurrency";

import { errorMessage } from "../../lib/errorMessage";
import type { Product, ProductInput } from "../../../domain/catalog";
import {
  isProductView,
  productsInView,
  type ProductView,
} from "../../../domain/inventory";
import { hasPackageData } from "../../../domain/shipping";
import { slugify } from "../../../domain/slugify";
import { useServices } from "../../services";

const VIEW_LABELS: Record<ProductView, string> = {
  todos: "Todos",
  activos: "Activos",
  inactivos: "Inactivos",
  "bajo-stock": "Bajo stock",
  agotados: "Agotados",
  "sin-medidas": "Sin medidas de envío",
};

/** Copia para partir de ella: oculta y sin stock hasta que se revise. */
function duplicate(product: Product): Product {
  const name = `${product.name} (copia)`;
  return {
    ...product,
    name,
    slug: slugify(name),
    stock: 0,
    is_active: false,
    is_featured: false,
  };
}

export default function AdminProducts() {
  const services = useServices();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [params, setParams] = useSearchParams();
  // El Resumen enlaza a ?nuevo=1 para abrir el formulario directamente.
  const [formOpen, setFormOpen] = useState(params.get("nuevo") === "1");
  const [template, setTemplate] = useState<Product | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const { rememberOpener, heading, restoreFocus } = useRowFocus();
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

  const categoryMap = Object.fromEntries(
    categories.map((category) => [category.id, category.name]),
  );

  const viewParam = params.get("ver");
  const view = isProductView(viewParam) ? viewParam : "todos";
  const categoryId = params.get("categoria") ?? "";

  const setParam = (name: string, value: string) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true },
    );

  // Se filtra aquí lo ya cargado. El conteo de cada vista respeta los demás filtros.
  const searchTerm = search.toLowerCase().trim();
  const matching = products.filter(
    (product) =>
      (!categoryId || product.category_id === categoryId) &&
      (product.name.toLowerCase().includes(searchTerm) ||
        product.slug.toLowerCase().includes(searchTerm)),
  );
  const filtered = productsInView(matching, view);
  const hasFilters = Boolean(search || categoryId || view !== "todos");

  const openForm = (
    button: HTMLElement,
    { product = null, copyOf = null }: {
      product?: Product | null;
      copyOf?: Product | null;
    } = {},
  ) => {
    rememberOpener(button);
    setEditing(product);
    setTemplate(copyOf && duplicate(copyOf));
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    setTemplate(null);
    setParam("nuevo", "");
  };

  /*
   * Publicar u ocultar sin abrir el formulario
   */
  const togglePublished = async (product: Product) => {
    // Sin desactivar el interruptor, que perdería el foco del teclado.
    if (toggling) return;
    const is_active = !product.is_active;
    setToggling(product.id);
    try {
      await services.products.update(product.id, { is_active });
      toast.success(
        is_active
          ? `${product.name} ya está visible en la tienda.`
          : `${product.name} quedó oculto en la tienda.`,
      );
      await Promise.all(
        ["admin-products", "products"].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] }),
        ),
      );
    } catch (error) {
      console.error("Error cambiando la visibilidad:", error);
      toast.error(errorMessage(error, "No se pudo cambiar el producto."));
    } finally {
      setToggling(null);
    }
  };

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

      closeForm();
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
          <h1
            ref={heading}
            tabIndex={-1}
            className="font-display text-3xl sm:text-4xl font-semibold text-primary rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Productos
          </h1>

          <p
            role="status"
            className="text-sm text-muted-foreground font-body mt-1"
          >
            {isLoading
              ? "Cargando productos…"
              : `${filtered.length} ${filtered.length === 1 ? "producto" : "productos"}`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <CategoriesDialog
            categories={categories}
            products={products}
            disabled={isLoading}
          />

          <Button
            onClick={(e) => openForm(e.currentTarget)}
            className="bg-accent text-accent-foreground hover:bg-accent/90 rounded-full"
          >
            <Plus className="w-4 h-4 mr-1" />
            Nuevo producto
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <div className="space-y-4 mb-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:max-w-2xl">
          <div>
            <Label htmlFor="products-search">Buscar</Label>
            <div className="relative mt-1.5">
              <Search
                aria-hidden="true"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
              />
              <Input
                id="products-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Nombre o dirección"
                className="pl-9 rounded-xl"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="products-category">Categoría</Label>
            <select
              id="products-category"
              value={categoryId}
              onChange={(e) => setParam("categoria", e.target.value)}
              className="mt-1.5 h-9 w-full rounded-xl border border-input bg-transparent px-3 text-base md:text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">Todas</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div role="group" aria-label="Filtrar" className="flex gap-1.5 flex-wrap">
          {(Object.keys(VIEW_LABELS) as ProductView[]).map((item) => (
            <FilterButton
              key={item}
              label={VIEW_LABELS[item]}
              count={productsInView(matching, item).length}
              pressed={view === item}
              onClick={() => setParam("ver", item === "todos" ? "" : item)}
            />
          ))}
          {hasFilters && (
            <Button
              variant="link"
              size="sm"
              onClick={() => {
                setSearch("");
                setParams({}, { replace: true });
              }}
            >
              Quitar filtros
            </Button>
          )}
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground font-body">
          {hasFilters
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

                  <th className="text-right font-medium px-4 py-3 hidden sm:table-cell">
                    Precio
                  </th>

                  <th className="text-center font-medium px-4 py-3 hidden sm:table-cell">
                    Stock
                  </th>

                  <th className="text-center font-medium px-4 py-3 hidden sm:table-cell">
                    Visible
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
                            className="hidden sm:block w-10 h-10 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <div aria-hidden="true" className="hidden sm:flex w-10 h-10 shrink-0 rounded-lg bg-secondary items-center justify-center text-muted-foreground/40">
                            ✦
                          </div>
                        )}

                        <div className="min-w-0">
                          <div className="font-medium flex flex-wrap items-center gap-x-2">
                            {product.name}

                            {product.is_featured && (
                              <Badge className="bg-accent/10 text-accent border-0 text-[10px]">
                                Destacado
                              </Badge>
                            )}

                            {!product.is_active && (
                              <Badge variant="secondary" className="text-[10px]">
                                Inactivo
                              </Badge>
                            )}
                          </div>

                          <p className="text-xs text-muted-foreground truncate">
                            {product.slug}
                          </p>

                          <p className="text-xs sm:hidden">
                            {formatCOP(product.price)} · {product.stock} u.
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
                    <td className="px-4 py-3 text-right font-medium hidden sm:table-cell">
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

                    {/* Visible */}
                    <td className="px-4 py-3 hidden sm:table-cell text-center">
                      <Switch
                        checked={product.is_active}
                        aria-busy={toggling === product.id || undefined}
                        onClick={(e) => {
                          rememberOpener(e.currentTarget);
                        }}
                        onCheckedChange={() => void togglePublished(product)}
                        aria-label={`Mostrar ${product.name} en la tienda`}
                      />
                    </td>

                    {/* Acciones */}
                    <td className="px-2 sm:px-4 py-3">
                      <div className="flex justify-end sm:gap-1 max-sm:[&>button]:w-8">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Editar ${product.name}`}
                          onClick={(e) =>
                            openForm(e.currentTarget, { product })
                          }
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Duplicar ${product.name}`}
                          title="Duplicar"
                          onClick={(e) =>
                            openForm(e.currentTarget, { copyOf: product })
                          }
                        >
                          <Copy className="w-4 h-4" />
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Eliminar ${product.name}`}
                          onClick={(e) => {
                            rememberOpener(e.currentTarget);
                            setDeleting(product);
                          }}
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
          if (!open) closeForm();
        }}
        product={editing}
        template={template}
        categories={categories}
        onSave={handleSave}
        onCloseAutoFocus={restoreFocus}
      />

      {/* Confirmación de eliminación */}
      <ConfirmDialog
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
        onCloseAutoFocus={restoreFocus}
      />
    </div>
  );
}
