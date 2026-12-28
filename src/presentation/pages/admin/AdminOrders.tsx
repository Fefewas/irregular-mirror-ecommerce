import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Input } from "../../components/ui/input";
import { Loader2, Search, Eye } from "lucide-react";
import { toast } from "sonner";
import OrderDetailDialog from "../../components/admin/OrderDetailDialog";
import { formatCOP } from "../../lib/formatCurrency";
import { errorMessage } from "../../lib/errorMessage";
import type { Order, OrderStatus } from "../../../domain/order";

const STATUS_FILTERS = [
  "todos",
  "pendiente",
  "pagado",
  "enviado",
  "entregado",
  "cancelado",
];

const STATUS_STYLES: Record<OrderStatus, string> = {
  pendiente: "bg-amber-100 text-amber-700",
  pagado: "bg-blue-100 text-blue-700",
  enviado: "bg-purple-100 text-purple-700",
  entregado: "bg-green-100 text-green-700",
  cancelado: "bg-red-100 text-red-700",
};

import { useServices } from "../../services";

export default function AdminOrders() {
  const services = useServices();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [selected, setSelected] = useState<Order | null>(null);

  const {
    data: orders = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: () => services.orders.list(),
  });

  const filtered = orders.filter((order) => {
    const matchStatus =
      statusFilter === "todos" || order.status === statusFilter;

    const q = search.toLowerCase().trim();

    const matchSearch =
      !q ||
      order.order_number?.toLowerCase().includes(q) ||
      order.customer_name?.toLowerCase().includes(q) ||
      order.customer_email?.toLowerCase().includes(q);

    return matchStatus && matchSearch;
  });

  const handleSave = async (newStatus: OrderStatus) => {
    if (!selected) return;

    try {
      await services.orders.updateStatus(selected.id, newStatus);

      toast.success("Estado actualizado");

      setSelected(null);

      // El cambio de estado puede mover el inventario.
      await Promise.all(
        ["admin-orders", "admin-products", "products"].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] }),
        ),
      );
    } catch (error) {
      console.error("Error actualizando estado:", error);

      toast.error(
        errorMessage(error, "No se pudo actualizar el estado del pedido."),
      );
    }
  };

  if (error) {
    return (
      <div className="p-6 lg:p-10 max-w-7xl mx-auto">
        <div className="text-center py-20">
          <p className="font-body text-destructive">
            No se pudieron cargar los pedidos.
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
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-primary">
          Pedidos
        </h1>

        <p className="text-sm text-muted-foreground font-body mt-1">
          {filtered.length} pedidos
        </p>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />

          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por número, cliente..."
            className="pl-9 rounded-xl"
          />
        </div>

        <div className="flex gap-1.5 flex-wrap">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-full text-sm font-body capitalize transition-colors ${
                statusFilter === status
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:bg-secondary/70"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Loading */}
      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground font-body">
          No hay pedidos.
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm font-body">
              <thead className="bg-secondary/50 text-muted-foreground">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Pedido</th>

                  <th className="text-left font-medium px-4 py-3 hidden md:table-cell">
                    Cliente
                  </th>

                  <th className="text-left font-medium px-4 py-3 hidden lg:table-cell">
                    Ciudad
                  </th>

                  <th className="text-left font-medium px-4 py-3">Estado</th>

                  <th className="text-right font-medium px-4 py-3 hidden sm:table-cell">
                    Total
                  </th>

                  <th className="text-right font-medium px-4 py-3 w-12" />
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filtered.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-secondary/30 cursor-pointer"
                    onClick={() => setSelected(order)}
                  >
                    {/* Pedido */}
                    <td className="px-4 py-3">
                      <p className="font-medium">{order.order_number}</p>

                      <p className="text-xs text-muted-foreground">
                        {order.created_at
                          ? new Date(order.created_at).toLocaleDateString(
                              "es-CO",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              },
                            )
                          : ""}
                      </p>
                    </td>

                    {/* Cliente */}
                    <td className="px-4 py-3 hidden md:table-cell">
                      <p className="font-medium">{order.customer_name}</p>

                      <p className="text-xs text-muted-foreground truncate">
                        {order.customer_email}
                      </p>
                    </td>

                    {/* Ciudad */}
                    <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">
                      {order.shipping_city || "—"}
                    </td>

                    {/* Estado */}
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                          STATUS_STYLES[order.status] ||
                          "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {order.status}
                      </span>
                      {order.stock_shortage && (
                        <span className="block mt-1 text-xs font-medium text-destructive">
                          Sin stock suficiente
                        </span>
                      )}
                    </td>

                    {/* Total */}
                    <td className="px-4 py-3 hidden sm:table-cell text-right font-medium">
                      {formatCOP(order.total)}
                    </td>

                    {/* Ver */}
                    <td className="px-4 py-3 text-right text-muted-foreground">
                      <Eye className="w-4 h-4 inline-block" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <OrderDetailDialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        order={selected}
        onSave={handleSave}
      />
    </div>
  );
}
