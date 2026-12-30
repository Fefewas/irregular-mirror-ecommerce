import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Package,
  Plus,
  ShoppingBag,
  AlertTriangle,
  XCircle,
  PackageX,
  ArrowRight,
} from "lucide-react";

import { formatCOP } from "../../lib/formatCurrency";

import { summarizeInventory } from "../../../domain/inventory";
import { summarizeOrders, topProducts } from "../../../domain/order";
import OrderStatusBadge from "../../components/admin/OrderStatusBadge";
import ReadyToSell from "../../components/admin/ReadyToSell";
import { useServices } from "../../services";

export default function AdminDashboard() {
  const services = useServices();
  const {
    data: products = [],
    isLoading: productsLoading,
    isError: productsError,
  } = useQuery({
    queryKey: ["products"],
    queryFn: () => services.products.list(),
  });

  const {
    data: categories = [],
    isLoading: categoriesLoading,
    isError: categoriesError,
  } = useQuery({
    queryKey: ["categories"],
    queryFn: () => services.categories.list(),
  });

  /*
   * Inventario
   */
  const {
    lowStock,
    outOfStock,
    withoutPackage,
    value: inventoryValue,
  } = summarizeInventory(products);

  const {
    data: orders = [],
    isLoading: ordersLoading,
    isError: ordersError,
  } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: () => services.orders.list(),
  });

  const now = new Date();
  const { toShip, shortage, unpaid, monthlySales, previousMonthSales } =
    summarizeOrders(orders, now);
  const bestSellers = topProducts(
    orders,
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - 90),
    5,
  );
  // La API los entrega del más reciente al más antiguo.
  const recentOrders = orders.slice(0, 5);
  // Sin datos no se muestra un 0, que se leería como «no hay nada pendiente».
  const orderValue = (value: string | number) =>
    ordersLoading || ordersError ? "—" : value;
  const catalogLoading = productsLoading || categoriesLoading;
  const productValue = (value: string | number) =>
    productsLoading || productsError ? "—" : value;

  const tasks = [
    {
      label: "Por enviar",
      value: orderValue(toShip),
      icon: ShoppingBag,
      to: "/admin/pedidos?estado=pagado",
      description: ordersError
        ? "No se pudieron cargar"
        : `Pagados sin despachar · ${orderValue(unpaid)} sin pagar`,
    },
    {
      label: "Con faltante",
      value: orderValue(shortage),
      icon: PackageX,
      to: "/admin/pedidos?estado=pagado&faltante=1",
      description: ordersError
        ? "No se pudieron cargar"
        : "Pagados sin stock suficiente",
    },
    {
      label: "Agotados",
      value: productValue(outOfStock.length),
      icon: XCircle,
      to: "/admin/productos?ver=agotados",
      description: productsError
        ? "No se pudieron cargar"
        : "Activos sin unidades",
    },
    {
      label: "Bajo stock",
      value: productValue(lowStock.length),
      icon: AlertTriangle,
      to: "/admin/productos?ver=bajo-stock",
      description: productsError ? "No se pudieron cargar" : "Por reponer",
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

      {(productsError || categoriesError) && (
        <p
          role="alert"
          className="mb-6 rounded-xl border border-destructive p-4 text-sm text-destructive font-body"
        >
          No se pudo cargar el catálogo. Recarga la página para ver el
          inventario al día.
        </p>
      )}

      {/* Tareas: cada una abre la lista ya filtrada */}
      <ul className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {tasks.map((task) => {
          const Icon = task.icon;

          return (
            <li key={task.label} className="min-w-0">
              <Link
                to={task.to}
                className="block h-full rounded-2xl border border-border bg-card p-4 sm:p-5 hover:border-primary/30 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="text-sm text-muted-foreground font-body">
                    {task.label}
                  </span>

                  <Icon
                    aria-hidden="true"
                    className={`w-4 h-4 shrink-0 ${
                      Number(task.value) > 0
                        ? "text-accent"
                        : "text-muted-foreground"
                    }`}
                  />
                </div>

                <p className="font-display text-2xl sm:text-3xl font-semibold text-primary wrap-anywhere">
                  {task.value}
                </p>

                <p className="text-xs text-muted-foreground font-body mt-1">
                  {task.description}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>

      <ReadyToSell withoutPackage={withoutPackage.length} />

      {/* Ventas */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <section className="min-w-0 rounded-2xl border border-border bg-card p-6">
          <h2 className="font-display text-xl font-semibold text-primary">
            Ventas del mes
          </h2>
          <p className="font-display text-3xl font-semibold text-primary mt-4 wrap-anywhere">
            {orderValue(formatCOP(monthlySales))}
          </p>
          <p className="text-sm text-muted-foreground font-body mt-1">
            {ordersError
              ? "No se pudieron cargar las ventas."
              : `Mes anterior completo: ${orderValue(formatCOP(previousMonthSales))}`}
          </p>
        </section>

        <section className="min-w-0 rounded-2xl border border-border bg-card p-6">
          <h2 className="font-display text-xl font-semibold text-primary">
            Más vendidos
          </h2>
          <p className="text-sm text-muted-foreground font-body mt-1">
            Últimos 90 días
          </p>
          {bestSellers.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground font-body">
              {ordersLoading
                ? "Cargando ventas…"
                : ordersError
                  ? "No se pudieron cargar las ventas."
                  : "Aún no hay ventas."}
            </p>
          ) : (
            <ol className="mt-4 space-y-2 text-sm font-body">
              {bestSellers.map((product) => (
                <li key={product.id} className="flex justify-between gap-3">
                  <span className="min-w-0 truncate">{product.name}</span>
                  <span className="shrink-0 font-medium">
                    {product.units} u.
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {/* Inventory + low stock */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Inventory */}
        <div className="min-w-0 rounded-2xl border border-border bg-card p-6">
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
                {productValue(products.length)}
              </p>
            </div>

            <div className="rounded-xl bg-secondary/50 p-4">
              <p className="text-xs text-muted-foreground font-body mb-1">
                Categorías
              </p>

              <p className="font-display text-2xl font-semibold text-primary">
                {catalogLoading || categoriesError ? "—" : categories.length}
              </p>
            </div>

            <div className="col-span-2 rounded-xl bg-secondary/50 p-4">
              <p className="text-xs text-muted-foreground font-body mb-1">
                Valor potencial del inventario
              </p>

              <p className="font-display text-2xl font-semibold text-primary">
                {productValue(formatCOP(inventoryValue))}
              </p>

              <p className="text-xs text-muted-foreground font-body mt-1">
                Valor de venta del stock disponible
              </p>
            </div>
          </div>
        </div>

        {/* Low stock */}
        <div className="min-w-0 rounded-2xl border border-border bg-card p-6">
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
                {productsLoading
                  ? "Cargando inventario…"
                  : productsError
                    ? "No se pudo cargar el inventario."
                    : "Todo el inventario está saludable."}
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
              to="/admin/productos?ver=activos"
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

        {ordersLoading || ordersError || recentOrders.length === 0 ? (
          <p
            role={ordersError ? "alert" : "status"}
            className="py-8 text-center text-sm text-muted-foreground font-body"
          >
            {ordersLoading
              ? "Cargando pedidos…"
              : ordersError
                ? "No se pudieron cargar los pedidos. Recarga la página."
                : "Aún no hay pedidos."}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {recentOrders.map((order) => (
              <li
                key={order.id}
                className="flex items-center justify-between gap-3 py-3 text-sm font-body"
              >
                <div className="min-w-0">
                  <p className="font-medium">{order.order_number}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {order.customer_name} ·{" "}
                    {new Date(order.created_at).toLocaleDateString("es-CO")}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-medium">{formatCOP(order.total)}</p>
                  <OrderStatusBadge status={order.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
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
            to="/admin/productos?nuevo=1"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-accent text-accent-foreground text-sm font-body font-medium hover:bg-accent/90"
          >
            <Plus className="w-4 h-4" />
            Nuevo producto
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
