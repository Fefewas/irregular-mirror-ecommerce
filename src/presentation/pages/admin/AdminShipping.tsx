import { useId, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { parseShippingCost, type ShippingRate } from "../../../domain/shipping";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { errorMessage } from "../../lib/errorMessage";
import { formatCOP } from "../../lib/formatCurrency";
import { useShippingRates } from "../../hooks/useShippingRates";

const toText = (cost: number | null) => (cost === null ? "" : String(cost));

type RateRowProps = {
  rate: ShippingRate;
  onSave: (department: string, cost: number | null) => Promise<void>;
};

function RateRow({ rate, onSave }: RateRowProps) {
  const [text, setText] = useState(toText(rate.cost));
  const [savedCost, setSavedCost] = useState(rate.cost);
  const [saving, setSaving] = useState(false);

  const cost = parseShippingCost(text);
  // Llegó otra tarifa: se muestra, salvo que haya una edición sin guardar.
  if (rate.cost !== savedCost) {
    setSavedCost(rate.cost);
    if (cost === savedCost) setText(toText(rate.cost));
  }
  const invalid = cost === undefined;
  const id = useId();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (cost === undefined) return;
    setSaving(true);
    try {
      await onSave(rate.department, cost);
      toast.success(`Tarifa de ${rate.department} guardada.`);
    } catch (error) {
      toast.error(errorMessage(error, "No se pudo guardar la tarifa."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <li>
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_10rem_auto] items-center gap-x-3 gap-y-2 p-4"
      >
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor={id} className="font-body text-sm font-medium">
            {rate.department}
          </label>
          <p className="text-xs text-muted-foreground font-body">
            {rate.cost === null
              ? "Sin cobertura"
              : rate.cost === 0
                ? "Envío gratis"
                : formatCOP(rate.cost)}
          </p>
        </div>
        <Input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          placeholder="Sin cobertura"
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-error` : undefined}
          className="rounded-xl"
        />
        <Button
          type="submit"
          variant="outline"
          aria-label={`Guardar tarifa de ${rate.department}`}
          disabled={saving || invalid || cost === rate.cost}
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
          Guardar
        </Button>
        {invalid && (
          <p
            id={`${id}-error`}
            className="col-span-full text-xs text-destructive font-body"
          >
            Escribe pesos sin decimales, por ejemplo 25000. Máximo 10.000.000.
          </p>
        )}
      </form>
    </li>
  );
}

export default function AdminShipping() {
  const { rates, unavailable, failed, reloadFailed, updateCost } =
    useShippingRates();
  const covered = rates.filter((rate) => rate.cost !== null).length;

  return (
    <div className="p-6 lg:p-10 max-w-3xl mx-auto">
      <h1 className="font-display text-3xl sm:text-4xl font-semibold text-primary">
        Envíos
      </h1>
      <p className="text-sm text-muted-foreground font-body mt-1 mb-8">
        Tarifa por pedido, en pesos. Déjala vacía si no envías a ese
        departamento o escribe 0 para envío gratis.
        {rates.length > 0 && ` Con cobertura: ${covered} de ${rates.length}.`}
      </p>

      {reloadFailed && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-destructive p-4 text-sm text-destructive font-body"
        >
          No se pudieron actualizar las tarifas y podrían haber cambiado. Guarda
          lo que tengas escrito y recarga la página.
        </p>
      )}

      {unavailable || rates.length === 0 ? (
        <p
          role={failed ? "alert" : "status"}
          className="py-20 text-center font-body text-muted-foreground"
        >
          {unavailable ??
            "No hay departamentos. Ejecuta la migración de envíos en Supabase."}
        </p>
      ) : (
        <ul className="rounded-2xl border border-border bg-card divide-y divide-border">
          {rates.map((rate) => (
            <RateRow key={rate.department} rate={rate} onSave={updateCost} />
          ))}
        </ul>
      )}
    </div>
  );
}
