import React, { useId, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Copy, Loader2, Mail, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import ConfirmDialog from "./ConfirmDialog";
import OrderStatusBadge from "./OrderStatusBadge";
import { whatsAppMessageUrl } from "../../content/store";
import { formatCOP } from "../../lib/formatCurrency";
import {
  isDispatched,
  nextStep,
  ORDER_STATUSES,
  type Order,
  type OrderDetailsInput,
  type OrderShipment,
  type OrderStatus,
} from "../../../domain/order";
import { toWhatsAppNumber } from "../../../domain/phone";

const PAYMENT_LABELS: Record<string, string> = {
  pending: "Pendiente",
  approved: "Aprobado",
  declined: "Rechazado",
  error: "Con error",
  expired: "Vencido",
  voided: "Anulado",
};

type ChangeStatus = (
  status: OrderStatus,
  options: {
    shipment?: OrderShipment;
    /** Notas escritas y sin guardar: se guardan con el cambio. */
    notes?: string | null;
  },
) => Promise<void>;
type SaveDetails = (details: OrderDetailsInput) => Promise<void>;

type OrderDetailDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: Order | null;
  onStatusChange: ChangeStatus;
  onDetailsChange: SaveDetails;
  onCloseAutoFocus?: (event: Event) => void;
};

export default function OrderDetailDialog({
  open,
  onOpenChange,
  order,
  onStatusChange,
  onDetailsChange,
  onCloseAutoFocus,
}: OrderDetailDialogProps) {
  if (!order) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-2xl max-h-[90vh] overflow-y-auto"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            Pedido {order.order_number}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Datos del pedido y acciones para despacharlo.
          </DialogDescription>
          <div>
            <OrderStatusBadge status={order.status} />
          </div>
        </DialogHeader>
        {/* La clave descarta lo escrito al pasar a otro pedido. */}
        <OrderDetail
          key={order.id}
          order={order}
          onStatusChange={onStatusChange}
          onDetailsChange={onDetailsChange}
        />
      </DialogContent>
    </Dialog>
  );
}

type Confirmation = {
  status: OrderStatus;
  title: string;
  description: string;
  confirmLabel: string;
  destructive: boolean;
};

const CONFIRM_PAYMENT: Confirmation = {
  status: "pagado",
  title: "Confirmar pago manual",
  description:
    "Hazlo solo si ya recibiste el dinero por fuera de Wompi. El pedido pasa a «pagado» y se descuenta el inventario.",
  confirmLabel: "Confirmar pago",
  destructive: false,
};

function cancellation(order: Order): Confirmation {
  const stock =
    isDispatched(order.status)
      ? "El inventario no se repone: si el producto vuelve, ajústalo a mano."
      : "Si ya se había descontado inventario, se repone.";
  const refund =
    order.payment_status === "approved"
      ? " Cancelar no devuelve el dinero: haz el reembolso en Wompi."
      : "";
  return {
    status: "cancelado",
    title: `Cancelar pedido ${order.order_number}`,
    description: `${stock}${refund}`,
    confirmLabel: "Cancelar pedido",
    destructive: true,
  };
}

function OrderDetail({
  order,
  onStatusChange,
  onDetailsChange,
}: {
  order: Order;
  onStatusChange: ChangeStatus;
  onDetailsChange: SaveDetails;
}) {
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState<"payment" | "cancel" | null>(
    null,
  );
  const [notes, setNotes] = useState(order.admin_notes ?? "");
  // La confirmación no tiene un disparador de Radix: el foco se devuelve a mano.
  const opener = useRef<HTMLElement | null>(null);

  const run = async (action: () => Promise<void>) => {
    setSaving(true);
    try {
      await action();
    } finally {
      setSaving(false);
    }
  };

  const ask = (action: "payment" | "cancel", button: HTMLElement | null) => {
    opener.current = button;
    setConfirming(action);
  };

  const notesChanged = notes.trim() !== (order.admin_notes ?? "");
  // El diálogo se cierra al cambiar el estado: las notas pendientes van con él.
  const changeStatus = (status: OrderStatus, shipment?: OrderShipment) =>
    run(() =>
      onStatusChange(status, {
        ...(shipment && { shipment }),
        ...(notesChanged && { notes: notes.trim() || null }),
      }),
    );

  const step = nextStep(order.status);
  // Se arma con el pedido actual, por si cambió con la confirmación abierta.
  let confirmation: Confirmation | null = null;
  if (confirming === "cancel") confirmation = cancellation(order);
  if (confirming === "payment" && step === "confirm-payment") {
    confirmation = CONFIRM_PAYMENT;
  }

  return (
    <div className="min-w-0 space-y-6">
      {order.stock_shortage && (
        <p className="rounded-lg border border-destructive p-3 text-sm text-destructive font-body">
          Sin stock suficiente: el pedido se confirmó, pero no había existencias
          para todo. Confírmalo con el cliente antes de enviarlo.
        </p>
      )}

      {step && (
        <section
          aria-labelledby="order-next-step"
          className="space-y-3 rounded-xl border border-accent/40 bg-accent/5 p-4"
        >
          <h3
            id="order-next-step"
            className="font-body text-sm font-semibold text-primary"
          >
            Siguiente paso
          </h3>
          {step === "confirm-payment" && (
            <>
              <p className="text-sm text-muted-foreground font-body">
                Con Wompi el pago se confirma solo. Usa este botón únicamente si
                te pagaron por otro medio.
              </p>
              <Button
                type="button"
                disabled={saving}
                onClick={(e) => ask("payment", e.currentTarget)}
              >
                Confirmar pago manual
              </Button>
            </>
          )}
          {step === "ship" && (
            <ShipmentForm
              order={order}
              saving={saving}
              submitLabel="Registrar envío"
              help="El cliente recibe un correo con estos datos."
              onSubmit={(shipment) => changeStatus("enviado", shipment)}
            />
          )}
          {step === "deliver" && (
            <Button
              type="button"
              disabled={saving}
              onClick={() => void changeStatus("entregado")}
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Marcar entregado
            </Button>
          )}
        </section>
      )}

      <CustomerSection order={order} />

      {isDispatched(order.status) && (
        <section className="space-y-3">
          <h3 className="font-body text-sm font-medium text-muted-foreground">
            Despacho
            {order.shipped_at &&
              ` · ${new Date(order.shipped_at).toLocaleDateString("es-CO")}`}
          </h3>
          <ShipmentForm
            order={order}
            saving={saving}
            submitLabel="Guardar guía"
            help="Corregirla no vuelve a enviar el correo al cliente."
            onSubmit={(shipment) => run(() => onDetailsChange(shipment))}
          />
        </section>
      )}

      <ItemsSection order={order} />

      <NotesForm
        notes={notes}
        changed={notesChanged}
        saving={saving}
        onChange={setNotes}
        onSubmit={() =>
          run(() => onDetailsChange({ admin_notes: notes.trim() || null }))
        }
      />

      <div className="space-y-4 border-t border-border pt-4">
        <CorrectStatus
          key={order.status}
          order={order}
          saving={saving}
          onSubmit={(status, shipment) => changeStatus(status, shipment)}
          onCancel={(button) => ask("cancel", button)}
        />
        {step && (
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            className="text-destructive hover:text-destructive"
            onClick={(e) => ask("cancel", e.currentTarget)}
          >
            Cancelar pedido
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmation)}
        onOpenChange={(open) => {
          if (!open) setConfirming(null);
        }}
        title={confirmation?.title ?? ""}
        description={confirmation?.description ?? ""}
        confirmLabel={confirmation?.confirmLabel}
        cancelLabel="Volver"
        destructive={confirmation?.destructive}
        loading={saving}
        onConfirm={async () => {
          if (confirmation) await changeStatus(confirmation.status);
          setConfirming(null);
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          opener.current?.focus();
        }}
      />
    </div>
  );
}

function ShipmentForm({
  order,
  saving,
  submitLabel,
  help,
  onSubmit,
}: {
  order: Order;
  saving: boolean;
  submitLabel: string;
  help: string;
  onSubmit: (shipment: OrderShipment) => Promise<void>;
}) {
  // Puede haber dos a la vez: el del siguiente paso y el de corregir el estado.
  const id = useId();
  const [carrier, setCarrier] = useState(
    order.carrier ?? (isDispatched(order.status) ? "" : "Servientrega"),
  );
  const [tracking, setTracking] = useState(order.tracking_number ?? "");

  return (
    <form
      className="space-y-3"
      onSubmit={(e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        void onSubmit({
          carrier: carrier.trim() || null,
          tracking_number: tracking.trim() || null,
        });
      }}
    >
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor={`${id}-carrier`}>Transportadora</Label>
          <Input
            id={`${id}-carrier`}
            value={carrier}
            maxLength={60}
            onChange={(e) => setCarrier(e.target.value)}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor={`${id}-tracking`}>Número de guía</Label>
          <Input
            id={`${id}-tracking`}
            value={tracking}
            maxLength={60}
            autoComplete="off"
            aria-describedby={`${id}-help`}
            onChange={(e) => setTracking(e.target.value)}
            className="mt-1.5"
          />
        </div>
      </div>
      <p
        id={`${id}-help`}
        className="text-xs text-muted-foreground font-body"
      >
        {help}
        {!tracking.trim() &&
          " Sin número de guía, el cliente no podrá rastrear su pedido."}
      </p>
      <Button type="submit" disabled={saving}>
        {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
        {submitLabel}
      </Button>
    </form>
  );
}

function CustomerSection({ order }: { order: Order }) {
  const whatsApp = toWhatsAppNumber(order.customer_phone);
  const greeting = `Hola, ${order.customer_name}. Te escribimos de Irregular Mirror sobre tu pedido ${order.order_number}.`;
  const place = [order.shipping_city, order.shipping_department]
    .filter(Boolean)
    .join(", ");

  const copyShipping = async () => {
    const text = [
      order.customer_name,
      order.customer_phone,
      order.shipping_address,
      place,
      order.shipping_notes,
    ]
      .filter(Boolean)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Datos de envío copiados.");
    } catch {
      toast.error("El navegador no dejó copiar. Selecciona el texto a mano.");
    }
  };

  return (
    <section className="space-y-3">
      <div className="grid sm:grid-cols-2 gap-4 font-body text-sm wrap-anywhere">
        <div className="space-y-1">
          <h3 className="font-medium text-muted-foreground">Cliente</h3>
          <p>{order.customer_name}</p>
          <p className="text-muted-foreground">{order.customer_email}</p>
          <p className="text-muted-foreground">{order.customer_phone}</p>
        </div>
        <div className="space-y-1">
          <h3 className="font-medium text-muted-foreground">Envío</h3>
          <p>{order.shipping_address}</p>
          <p className="text-muted-foreground">{place}</p>
          {order.shipping_notes && (
            <p className="text-muted-foreground italic">
              «{order.shipping_notes}»
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {whatsApp && (
          <Button asChild variant="outline" size="sm">
            <a
              href={whatsAppMessageUrl(whatsApp, greeting)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle className="w-4 h-4 mr-1" aria-hidden="true" />
              WhatsApp
              <span className="sr-only"> (abre otra ventana)</span>
            </a>
          </Button>
        )}
        <Button asChild variant="outline" size="sm">
          <a
            href={`mailto:${encodeURIComponent(order.customer_email)}?subject=${encodeURIComponent(`Tu pedido ${order.order_number}`)}`}
          >
            <Mail className="w-4 h-4 mr-1" aria-hidden="true" />
            Correo
          </a>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void copyShipping()}
        >
          <Copy className="w-4 h-4 mr-1" aria-hidden="true" />
          Copiar datos de envío
        </Button>
      </div>
    </section>
  );
}

function ItemsSection({ order }: { order: Order }) {
  return (
    <section className="space-y-3 font-body text-sm">
      <h3 className="font-medium text-muted-foreground">Productos</h3>
      <ul className="rounded-xl border border-border divide-y divide-border">
        {order.items.map((item, index) => (
          <li key={index} className="flex gap-3 p-3">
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
              <p className="font-medium wrap-anywhere">{item.product_name}</p>
              <p className="text-xs text-muted-foreground">
                {item.quantity} × {formatCOP(item.price)}
              </p>
            </div>
            <p className="font-medium">
              {formatCOP(item.price * item.quantity)}
            </p>
          </li>
        ))}
      </ul>

      <dl className="space-y-2 rounded-xl bg-secondary/30 p-4">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd>{formatCOP(order.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Envío</dt>
          <dd>
            {order.shipping_cost
              ? formatCOP(order.shipping_cost)
              : order.data_policy_accepted_at
                ? "Gratis"
                : "Por confirmar"}
          </dd>
        </div>
        <div className="flex justify-between border-t border-border pt-1 text-base font-semibold">
          <dt>Total</dt>
          <dd>{formatCOP(order.total)}</dd>
        </div>
      </dl>

      <p className="wrap-anywhere">
        <span className="text-muted-foreground">Pago en Wompi: </span>
        <span className="font-medium">
          {PAYMENT_LABELS[order.payment_status] ?? order.payment_status}
        </span>
        {order.payment_reference && (
          <span className="text-muted-foreground">
            {" "}
            · Ref: {order.payment_reference}
          </span>
        )}
      </p>
    </section>
  );
}

function NotesForm({
  notes,
  changed,
  saving,
  onChange,
  onSubmit,
}: {
  notes: string;
  changed: boolean;
  saving: boolean;
  onChange: (notes: string) => void;
  onSubmit: () => Promise<void>;
}) {
  return (
    <form
      onSubmit={(e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        void onSubmit();
      }}
    >
      <Label htmlFor="order-notes">Notas internas</Label>
      <Textarea
        id="order-notes"
        rows={2}
        maxLength={2000}
        value={notes}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby="order-notes-help"
        className="mt-1.5"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p
          id="order-notes-help"
          className="text-xs text-muted-foreground font-body"
        >
          Solo las ves tú; el cliente no.
        </p>
        <Button
          type="submit"
          variant="outline"
          size="sm"
          disabled={saving || !changed}
        >
          Guardar notas
        </Button>
      </div>
    </form>
  );
}

function CorrectStatus({
  order,
  saving,
  onSubmit,
  onCancel,
}: {
  order: Order;
  saving: boolean;
  onSubmit: (status: OrderStatus, shipment?: OrderShipment) => Promise<void>;
  /** Cancelar pasa por la misma confirmación que su botón. */
  onCancel: (button: HTMLElement | null) => void;
}) {
  const [status, setStatus] = useState(order.status);
  const save = useRef<HTMLButtonElement>(null);
  // El correo de envío sale una sola vez: se pide la guía antes.
  const shipping = status === "enviado" && order.status !== "enviado";

  return (
    <details className="font-body text-sm">
      <summary className="cursor-pointer rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Corregir estado
      </summary>
      <div className="mt-3 space-y-3">
        <Label htmlFor="order-status">Estado del pedido</Label>
        <Select
          value={status}
          onValueChange={(value) => setStatus(value as OrderStatus)}
        >
          <SelectTrigger id="order-status" className="capitalize">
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
        <p className="text-xs text-muted-foreground">
          Úsalo solo para arreglar una equivocación. Pagado, enviado o entregado
          descuentan el inventario una sola vez. Cancelar lo repone, salvo que
          el pedido ya estuviera enviado o entregado.
        </p>
        {shipping ? (
          <ShipmentForm
            order={order}
            saving={saving}
            submitLabel="Registrar envío"
            help="La primera vez que pasa a «enviado», el cliente recibe un correo con estos datos."
            onSubmit={(shipment) => onSubmit("enviado", shipment)}
          />
        ) : (
          <Button
            ref={save}
            type="button"
            variant="outline"
            disabled={saving || status === order.status}
            onClick={() => {
              if (status === "cancelado") onCancel(save.current);
              else void onSubmit(status);
            }}
          >
            Guardar estado
          </Button>
        )}
      </div>
    </details>
  );
}
