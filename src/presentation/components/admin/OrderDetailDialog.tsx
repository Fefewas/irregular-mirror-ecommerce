import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../ui/dialog";
import { useDraft } from "../../hooks/useDraft";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Loader2 } from "lucide-react";
import { formatCOP } from "../../lib/formatCurrency";
import type { Order, OrderStatus } from "../../../domain/order";

const ORDER_STATUSES: OrderStatus[] = [
  "pendiente",
  "pagado",
  "enviado",
  "entregado",
  "cancelado",
];

const toStatus = (order: Order | null): OrderStatus =>
  order?.status || "pendiente";

type OrderDetailDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: Order | null;
  onSave: (status: OrderStatus) => Promise<void>;
};

export default function OrderDetailDialog({
  open,
  onOpenChange,
  order,
  onSave,
}: OrderDetailDialogProps) {
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useDraft(order, open, toStatus);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(status);
    } finally {
      setSaving(false);
    }
  };

  if (!order) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            Pedido {order.order_number}
          </DialogTitle>
        </DialogHeader>
        {order.stock_shortage && (
          <p className="rounded-lg border border-destructive p-3 text-sm text-destructive font-body">
            Sin stock suficiente: el pedido se confirmó, pero no había existencias
            para todo. Confírmalo con el cliente antes de enviarlo.
          </p>
        )}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Cliente */}
          <div className="space-y-1">
            <h3 className="font-body text-sm font-medium text-muted-foreground">
              Cliente
            </h3>
            <p className="font-body text-sm">{order.customer_name}</p>
            <p className="font-body text-sm text-muted-foreground">
              {order.customer_email}
            </p>
            <p className="font-body text-sm text-muted-foreground">
              {order.customer_phone}
            </p>
          </div>

          {/* Envío */}
          <div className="space-y-1">
            <h3 className="font-body text-sm font-medium text-muted-foreground">
              Envío
            </h3>
            <p className="font-body text-sm">{order.shipping_address}</p>
            <p className="font-body text-sm text-muted-foreground">
              {order.shipping_city}
              {order.shipping_department
                ? `, ${order.shipping_department}`
                : ""}
            </p>
            {order.shipping_notes && (
              <p className="font-body text-sm text-muted-foreground italic pt-1">
                "{order.shipping_notes}"
              </p>
            )}
          </div>

          {/* Productos */}
          <div className="space-y-2">
            <h3 className="font-body text-sm font-medium text-muted-foreground">
              Productos
            </h3>
            <div className="rounded-xl border border-border divide-y divide-border">
              {order.items?.map((item, idx) => (
                <div key={idx} className="flex gap-3 p-3">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt=""
                      className="w-12 h-12 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-secondary" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-body font-medium truncate">
                      {item.product_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.quantity} × {formatCOP(item.price)}
                    </p>
                  </div>
                  <p className="text-sm font-body font-medium">
                    {formatCOP(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Totales */}
          <div className="space-y-2 rounded-xl bg-secondary/30 p-4">
            <div className="flex justify-between text-sm font-body">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCOP(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm font-body">
              <span className="text-muted-foreground">Envío</span>
              <span>
                {order.shipping_cost
                  ? formatCOP(order.shipping_cost)
                  : order.data_policy_accepted_at
                    ? "Gratis"
                    : "Por confirmar"}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold font-body pt-1 border-t border-border">
              <span>Total</span>
              <span>{formatCOP(order.total)}</span>
            </div>
          </div>

          {/* Pago */}
          <div className="flex items-center gap-2 text-sm font-body">
            <span className="text-muted-foreground">Pago:</span>
            <span className="font-medium capitalize">
              {order.payment_status || "pending"}
            </span>
            {order.payment_reference && (
              <span className="text-muted-foreground">
                · Ref: {order.payment_reference}
              </span>
            )}
          </div>

          {/* Cambiar estado */}
          <div>
            <Label className="font-body">Estado del pedido</Label>
            <Select value={status} onValueChange={(value) => setStatus(value as OrderStatus)}>
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ORDER_STATUSES.map((s) => (
                  <SelectItem key={s} value={s} className="capitalize">
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="mt-2 text-xs text-muted-foreground font-body">
              Pagado, enviado o entregado descuentan el inventario una sola vez.
              Cancelar lo repone, salvo que el pedido ya estuviera enviado o
              entregado.
            </p>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cerrar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Guardar estado
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
