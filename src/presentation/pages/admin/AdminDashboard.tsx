import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Package,
  FolderTree,
  Plus,
  TrendingUp,
  ShoppingBag,
  AlertTriangle,
  XCircle,
  DollarSign,
  ArrowRight,
} from "lucide-react";

import { formatCOP } from "../../lib/formatCurrency";
import { getProducts } from "../../services/api/products";
import { getCategories } from "../../services/api/categories";

export default function AdminDashboard() {
  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ["products"],
    queryFn: () => getProducts(),
  });

  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  });

  /*
   * Inventario
   */
  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 5);

  const outOfStock = products.filter((p) => p.stock === 0);

  const inventoryValue = products.reduce(
    (total, product) => total + (product.price || 0) * (product.stock || 0),
    0,
  );

  /*
   * Estas métricas quedarán conectadas cuando
   * implementemos los endpoints de estadísticas/pedidos.
   */
  const pendingOrders = 0;
  const monthlySales = 0;

  const isLoading = productsLoading || categoriesLoading;

  const stats = [
    {
      label: "Pedidos pendientes",
      value: pendingOrders,
      icon: ShoppingBag,
      to: "/admin/pedidos",
      description: "Requieren atención",
      accent: true,
    },
    {
      label: "Ventas del mes",
      value: formatCOP(monthlySales),
      icon: DollarSign,
      to: "/admin/pedidos",
      description: "Ingresos registrados",
      accent: true,
    },
    {
      label: "Bajo stock",
      value: lowStock.length,
      icon: AlertTriangle,
      to: "/admin/productos",
      description: "Productos por reponer",
      accent: false,
    },
    {
      label: "Agotados",
      value: outOfStock.length,
      icon: XCircle,
      to: "/admin/productos",
      description: "Sin unidades disponibles",
      accent: false,
    },
  ];

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <span className="font-body text-xs font-semibold uppercase tracking-[0.2em] text-accent">
          Administración
        </span>

        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-primary mt-2">
          Resumen
        </h1>

        <p className="font-body text-sm text-muted-foreground mt-2">
          Consulta rápidamente el estado de tu tienda y las tareas que requieren
          atención.
        </p>
      </div>

      {/* Main stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <Link
              key={stat.label}
              to={stat.to}
              className="group rounded-2xl border border-border bg-card p-5 hover:border-primary/30 transition-colors"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-muted-foreground font-body">
                  {stat.label}
                </span>

                <Icon
                  className={`w-4 h-4 ${
                    stat.accent ? "text-accent" : "text-muted-foreground"
                  }`}
                />
              </div>

              <p className="font-display text-2xl sm:text-3xl font-semibold text-primary">
                {isLoading ? "—" : stat.value}
              </p>

              <p className="text-xs text-muted-foreground font-body mt-1">
                {stat.description}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Inventory + low stock */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Inventory */}
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-primary">
                Inventario
              </h2>

              <p className="text-sm text-muted-foreground font-body mt-1">
                Estado actual del catálogo
              </p>
            </div>

            <Package className="w-5 h-5 text-muted-foreground" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-secondary/50 p-4">
              <p className="text-xs text-muted-foreground font-body mb-1">
                Productos
              </p>

              <p className="font-display text-2xl font-semibold text-primary">
                {isLoading ? "—" : products.length}
              </p>
            </div>

            <div className="rounded-xl bg-secondary/50 p-4">
              <p className="text-xs text-muted-foreground font-body mb-1">
                Categorías
              </p>

              <p className="font-display text-2xl font-semibold text-primary">
                {isLoading ? "—" : categories.length}
              </p>
            </div>

            <div className="col-span-2 rounded-xl bg-secondary/50 p-4">
              <p className="text-xs text-muted-foreground font-body mb-1">
                Valor potencial del inventario
              </p>

              <p className="font-display text-2xl font-semibold text-primary">
                {isLoading ? "—" : formatCOP(inventoryValue)}
              </p>

              <p className="text-xs text-muted-foreground font-body mt-1">
                Valor de venta del stock disponible
              </p>
            </div>
          </div>
        </div>

        {/* Low stock */}
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-primary">
                Atención requerida
              </h2>

              <p className="text-sm text-muted-foreground font-body mt-1">
                Productos que necesitan revisión
              </p>
            </div>

            <AlertTriangle className="w-5 h-5 text-destructive" />
          </div>

          {outOfStock.length === 0 && lowStock.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm text-muted-foreground font-body">
                Todo el inventario está saludable.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {outOfStock.slice(0, 3).map((product) => (
                <li
                  key={product.id}
                  className="flex items-center justify-between text-sm font-body"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <XCircle className="w-4 h-4 text-destructive shrink-0" />

                    <span className="truncate">{product.name}</span>
                  </div>

                  <span className="text-destructive font-medium ml-3">
                    Agotado
                  </span>
                </li>
              ))}

              {lowStock.slice(0, 3).map((product) => (
                <li
                  key={product.id}
                  className="flex items-center justify-between text-sm font-body"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AlertTriangle className="w-4 h-4 text-accent shrink-0" />

                    <span className="truncate">{product.name}</span>
                  </div>

                  <span className="text-accent font-medium ml-3">
                    {product.stock} u.
                  </span>
                </li>
              ))}
            </ul>
          )}

          {outOfStock.length + lowStock.length > 6 && (
            <Link
              to="/admin/productos"
              className="inline-flex items-center gap-1 text-sm text-accent hover:text-accent/80 font-body font-medium mt-5"
            >
              Ver todos
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>

      {/* Orders */}
      <div className="rounded-2xl border border-border bg-card p-6 mb-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-primary">
              Pedidos recientes
            </h2>

            <p className="text-sm text-muted-foreground font-body mt-1">
              Últimos pedidos realizados en la tienda
            </p>
          </div>

          <Link
            to="/admin/pedidos"
            className="inline-flex items-center gap-1 text-sm text-accent hover:text-accent/80 font-body font-medium"
          >
            Ver pedidos
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="py-8 text-center">
          <ShoppingBag className="w-8 h-8 text-muted-foreground mx-auto mb-3" />

          <p className="text-sm text-muted-foreground font-body">
            Los pedidos aparecerán aquí cuando se implemente la consulta.
          </p>
        </div>
      </div>

      {/* Quick actions */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-semibold text-primary">
            Acciones rápidas
          </h2>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/productos"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-accent text-accent-foreground text-sm font-body font-medium hover:bg-accent/90"
          >
            <Plus className="w-4 h-4" />
            Nuevo producto
          </Link>

          <Link
            to="/admin/categorias"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-border text-sm font-body font-medium hover:bg-secondary"
          >
            <Plus className="w-4 h-4" />
            Nueva categoría
          </Link>

          <Link
            to="/admin/pedidos"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-border text-sm font-body font-medium hover:bg-secondary"
          >
            <ShoppingBag className="w-4 h-4" />
            Ver pedidos
          </Link>
        </div>
      </div>
    </div>
  );
}
