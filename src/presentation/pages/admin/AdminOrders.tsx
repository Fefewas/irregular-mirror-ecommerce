import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Download, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import FilterButton from "../../components/admin/FilterButton";
import OrderDetailDialog from "../../components/admin/OrderDetailDialog";
import OrderStatusBadge from "../../components/admin/OrderStatusBadge";
import { useRowFocus } from "../../hooks/useRowFocus";
import { downloadText } from "../../lib/downloadText";
import { formatCOP } from "../../lib/formatCurrency";
import { errorMessage } from "../../lib/errorMessage";
import {
  filterOrders,
  localDay,
  ORDER_STATUSES,
  type OrderDetailsInput,
  type OrderShipment,
  type OrderStatus,
} from "../../../domain/order";
import { ordersToCsv } from "../../../domain/orderCsv";
import { useServices } from "../../services";

export default function AdminOrders() {
  const services = useServices();
  const queryClient = useQueryClient();

  // Los filtros van en la dirección para poder enlazarlos. La búsqueda no: puede
  // ser el nombre o el teléfono de un cliente y quedaría en el historial.
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { rememberOpener, heading, restoreFocus } = useRowFocus();

  const {
    data: orders = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: () => services.orders.list(),
  });

  const statusParam = params.get("estado");
  const status = ORDER_STATUSES.find((item) => item === statusParam);
  const from = params.get("desde") ?? "";
  const to = params.get("hasta") ?? "";
  const onlyShortage = params.get("faltante") === "1";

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

  // El conteo de cada estado respeta los demás filtros.
  const matching = filterOrders(orders, { search, from, to, onlyShortage });
  const filtered = status
    ? matching.filter((order) => order.status === status)
    : matching;
  const selected = orders.find((order) => order.id === selectedId) ?? null;
  const hasFilters = Boolean(status || search || from || to || onlyShortage);

  // Un cambio de estado puede mover el inventario.
  const refresh = () =>
    Promise.all(
      ["admin-orders", "admin-products", "products"].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] }),
      ),
    );

  const save = async (
    action: (id: string) => Promise<unknown>,
    message: string,
    closes: boolean,
  ) => {
    if (!selected) return;
    try {
      await action(selected.id);
      toast.success(message);
      // Si mientras tanto se abrió otro pedido, ese no se cierra.
      if (closes) setSelectedId((id) => (id === selected.id ? null : id));
      await refresh();
    } catch (error) {
      console.error("Error actualizando pedido:", error);
      toast.error(errorMessage(error, "No se pudo actualizar el pedido."));
    }
  };

  const changeStatus = (
    next: OrderStatus,
    { shipment, notes }: { shipment?: OrderShipment; notes?: string | null },
  ) =>
    save(
      async (id) => {
        // Primero las notas: si fallan, el estado no cambia y no se pierden.
        if (notes !== undefined) {
          await services.orders.updateDetails(id, { admin_notes: notes });
        }
        await services.orders.updateStatus(id, next, shipment);
      },
      "Estado actualizado",
      true,
    );

  const changeDetails = (details: OrderDetailsInput) =>
    save(
      (id) => services.orders.updateDetails(id, details),
      "Pedido actualizado",
      false,
    );

  if (error) {
    return (
      <div className="p-6 lg:p-10 max-w-7xl mx-auto">
        <div role="alert" className="text-center py-20">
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1
            ref={heading}
            tabIndex={-1}
            className="font-display text-3xl sm:text-4xl font-semibold text-primary rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Pedidos
          </h1>

          <p
            role="status"
            className="text-sm text-muted-foreground font-body mt-1"
          >
            {isLoading
              ? "Cargando pedidos…"
              : `${filtered.length} ${filtered.length === 1 ? "pedido" : "pedidos"}`}
          </p>
        </div>

        <Button
          variant="outline"
          className="rounded-full self-start"
          disabled={filtered.length === 0}
          onClick={() =>
            downloadText(
              `pedidos-${localDay(new Date())}.csv`,
              "text/csv;charset=utf-8",
              ordersToCsv(filtered),
            )
          }
        >
          <Download className="w-4 h-4 mr-1" aria-hidden="true" />
          Exportar a Excel (CSV)
        </Button>
      </div>

      {/* Filtros */}
      <div className="space-y-4 mb-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="sm:col-span-2 lg:col-span-1">
            <Label htmlFor="orders-search">Buscar</Label>
            <div className="relative mt-1.5">
              <Search
                aria-hidden="true"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
              />
              <Input
                id="orders-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Número, cliente, teléfono o guía"
                className="pl-9 rounded-xl"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="orders-from">Desde</Label>
            <Input
              id="orders-from"
              type="date"
              value={from}
              max={to || undefined}
              onChange={(e) => setParam("desde", e.target.value)}
              className="mt-1.5 rounded-xl"
            />
          </div>
          <div>
            <Label htmlFor="orders-to">Hasta</Label>
            <Input
              id="orders-to"
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => setParam("hasta", e.target.value)}
              className="mt-1.5 rounded-xl"
            />
          </div>
        </div>

        <div role="group" aria-label="Filtrar" className="flex gap-1.5 flex-wrap">
          {[undefined, ...ORDER_STATUSES].map((item) => (
            <FilterButton
              key={item ?? "todos"}
              pressed={status === item}
              onClick={() => setParam("estado", item ?? "")}
              label={item ?? "todos"}
              count={
                item
                  ? matching.filter((order) => order.status === item).length
                  : matching.length
              }
            />
          ))}
          <FilterButton
            pressed={onlyShortage}
            onClick={() => setParam("faltante", onlyShortage ? "" : "1")}
            label="sin stock suficiente"
          />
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

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground font-body">
          {hasFilters
            ? "Ningún pedido coincide con los filtros."
            : "Aún no hay pedidos."}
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
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filtered.map((order) => (
                  // El clic del botón también llega aquí: toda la fila abre el pedido.
                  <tr
                    key={order.id}
                    className="hover:bg-secondary/30 cursor-pointer"
                    onClick={(e) => {
                      rememberOpener(e.currentTarget.querySelector("button"));
                      setSelectedId(order.id);
                    }}
                  >
                    <td className="px-4 py-3">
                      {/* design-qa: permitir BOTON_SIN_ACCION (su clic lo atiende la fila) */}
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        className="rounded text-left font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {order.order_number}
                      </button>
                      <p className="text-xs text-muted-foreground">
                        {new Date(order.created_at).toLocaleDateString(
                          "es-CO",
                          { day: "2-digit", month: "short", year: "numeric" },
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground wrap-anywhere md:hidden">
                        {order.customer_name}
                      </p>
                    </td>

                    <td className="px-4 py-3 hidden md:table-cell">
                      <p className="font-medium">{order.customer_name}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {order.customer_email}
                      </p>
                    </td>

                    <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">
                      {order.shipping_city || "—"}
                    </td>

                    <td className="px-4 py-3">
                      <OrderStatusBadge status={order.status} />
                      {order.stock_shortage && (
                        <span className="block mt-1 text-xs font-medium text-destructive">
                          Sin stock suficiente
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 hidden sm:table-cell text-right font-medium">
                      {formatCOP(order.total)}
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
          if (!open) setSelectedId(null);
        }}
        order={selected}
        onStatusChange={changeStatus}
        onDetailsChange={changeDetails}
        onCloseAutoFocus={restoreFocus}
      />
    </div>
  );
}
