import React from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import {
  Package,
  FolderTree,
  Store,
  LayoutDashboard,
  ShoppingBag,
  LogOut,
  Truck,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import PageBoundary from "../PageBoundary";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useServices } from "../../services";

const navItems = [
  { label: "Resumen", path: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Productos", path: "/admin/productos", icon: Package },
  { label: "Categorías", path: "/admin/categorias", icon: FolderTree },
  { label: "Pedidos", path: "/admin/pedidos", icon: ShoppingBag },
  { label: "Envíos", path: "/admin/envios", icon: Truck },
];

export default function AdminLayout() {
  const location = useLocation();
  const { session } = useServices();
  const queryClient = useQueryClient();
  const section = navItems.find((item) =>
    location.pathname.startsWith(item.path),
  );
  usePageMeta(section ? `${section.label} · Panel` : "Panel");

  const logout = () => {
    session.clear(); // AdminRoute redirige al login
    queryClient.removeQueries(); // no dejar datos de clientes en memoria
  };

  return (
    <div className="min-h-screen bg-secondary/20 flex">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 border-r border-border bg-card hidden lg:flex flex-col">
        <div className="p-6 border-b border-border">
          <h1 className="font-display text-2xl font-semibold text-primary">
            Irregular Mirror
          </h1>
          <p className="text-xs text-muted-foreground font-body mt-0.5">
            Panel administrativo
          </p>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-body text-sm transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground hover:bg-secondary"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-border">
          <Link
            to="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg font-body text-sm text-muted-foreground hover:bg-secondary transition-colors"
          >
            <Store className="w-4 h-4" />
            Ver tienda
          </Link>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-body text-sm text-muted-foreground hover:bg-secondary transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 inset-x-0 z-30 bg-card border-b border-border flex items-center justify-between px-4 h-14">
        <span className="font-display text-lg font-semibold text-primary">
          Admin
        </span>
        <div className="flex gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={`p-2 rounded-lg ${active ? "bg-primary text-primary-foreground" : "text-foreground"}`}
              >
                <Icon className="w-5 h-5" />
              </Link>
            );
          })}
          <button
            type="button"
            onClick={logout}
            aria-label="Cerrar sesión"
            className="p-2 rounded-lg text-foreground"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Content */}
      <main className="flex-1 min-w-0 pt-14 lg:pt-0">
        <PageBoundary>
          <Outlet />
        </PageBoundary>
      </main>
    </div>
  );
}
