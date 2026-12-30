import { useId, useState } from "react";
import { toast } from "sonner";
import type {
  ShippingRate,
  ShippingSettings,
  ShippingZoneName,
  ShippingZoneTariff,
} from "../../../domain/shipping";
import NumbersForm, { type NumberField } from "../../components/admin/NumbersForm";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { useShippingConfig } from "../../hooks/useShippingConfig";
import { useShippingRates } from "../../hooks/useShippingRates";
import { errorMessage } from "../../lib/errorMessage";

const ZONE_LABELS: Record<ShippingZoneName, string> = {
  urbano: "Urbano",
  zonal: "Zonal",
  capital: "Capital",
  nacional: "Nacional",
  territorial: "Territorial",
  especial: "Especial",
};
/** Radix no admite una opción con valor vacío. */
const NO_COVERAGE = "sin-cobertura";

const TARIFF_FIELDS: NumberField<keyof ShippingZoneTariff>[] = [
  { key: "first_kg", label: "Kilo inicial" },
  { key: "extra_kg", label: "Kilo adicional" },
  {
    key: "heavy_min",
    label: "Flete mínimo, caja pesada",
    kind: "optional-pesos",
  },
  {
    key: "heavy_per_kg",
    label: "Tarifa por kilo, caja pesada",
    kind: "optional-pesos",
  },
];

const SETTINGS_FIELDS: NumberField<keyof ShippingSettings>[] = [
  {
    key: "margin_pct",
    label: "Margen (%)",
    kind: "decimal",
    hint: "Se suma al costo. Negativo si la tienda asume una parte; −100 es envío gratis.",
  },
  { key: "packing_cost", label: "Empaque por caja" },
  { key: "rounding", label: "Redondear hacia arriba a" },
  { key: "insurance_pct", label: "Seguro (% del precio)", kind: "decimal" },
  { key: "light_insurance_min", label: "Seguro mínimo, caja liviana" },
  { key: "heavy_insurance_min", label: "Seguro mínimo, caja pesada" },
  {
    key: "light_max_kg",
    label: "Caja liviana hasta (kg)",
    kind: "decimal",
    hint: "Por encima de este peso se cobra como caja pesada.",
  },
  {
    key: "light_factor",
    label: "Factor de volumen, liviana (kg/m³)",
    kind: "decimal",
  },
  {
    key: "heavy_factor",
    label: "Factor de volumen, pesada (kg/m³)",
    kind: "decimal",
  },
  { key: "max_side_cm", label: "Lado máximo (cm)", kind: "decimal" },
  { key: "max_weight_kg", label: "Peso máximo (kg)", kind: "decimal" },
];

function DepartmentRow({
  rate,
  onSave,
}: {
  rate: ShippingRate;
  onSave: (department: string, zone: ShippingZoneName | null) => Promise<void>;
}) {
  const id = useId();
  const [saving, setSaving] = useState(false);

  const save = async (value: string) => {
    setSaving(true);
    try {
      await onSave(
        rate.department,
        value === NO_COVERAGE ? null : (value as ShippingZoneName),
      );
      toast.success(`Trayecto de ${rate.department} guardado.`);
    } catch (error) {
      toast.error(errorMessage(error, "No se pudo guardar el trayecto."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <li className="grid sm:grid-cols-[1fr_10rem] items-center gap-x-3 gap-y-2 p-4">
      <label htmlFor={id} className="font-body text-sm font-medium">
        {rate.department}
      </label>
      <Select
        value={rate.zone ?? NO_COVERAGE}
        disabled={saving}
        onValueChange={(value) => void save(value)}
      >
        <SelectTrigger id={id} className="rounded-xl">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_COVERAGE}>Sin cobertura</SelectItem>
          {Object.entries(ZONE_LABELS).map(([zone, label]) => (
            <SelectItem key={zone} value={zone}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </li>
  );
}

function Destinations() {
  const { rates, unavailable, failed, updateZone } = useShippingRates();
  const covered = rates.filter((rate) => rate.zone !== null).length;

  return (
    <section aria-labelledby="destinos" className="space-y-4">
      <div>
        <h2
          id="destinos"
          className="font-display text-2xl font-semibold text-primary"
        >
          Destinos
        </h2>
        <p className="text-sm text-muted-foreground font-body mt-1">
          Trayecto de Servientrega desde tu ciudad hasta cada departamento. Se
          guarda al elegirlo.
          {rates.length > 0 && ` Con cobertura: ${covered} de ${rates.length}.`}
        </p>
      </div>
      {unavailable || rates.length === 0 ? (
        <p
          role={failed ? "alert" : "status"}
          className="py-12 text-center font-body text-muted-foreground"
        >
          {unavailable ??
            "No hay departamentos. Ejecuta la migración de envíos en Supabase."}
        </p>
      ) : (
        <ul className="rounded-2xl border border-border bg-card divide-y divide-border">
          {rates.map((rate) => (
            <DepartmentRow
              key={rate.department}
              rate={rate}
              onSave={updateZone}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function Formula() {
  const { config, failed, reloadFailed, updateZone, updateSettings } =
    useShippingConfig();

  if (!config) {
    return (
      <p
        role={failed ? "alert" : "status"}
        className="py-12 text-center font-body text-muted-foreground"
      >
        {failed
          ? "No se pudieron cargar las tarifas. Recarga la página; si sigue igual, revisa que la migración de envíos esté ejecutada en Supabase."
          : "Cargando tarifas y ajustes…"}
      </p>
    );
  }

  return (
    <>
      {reloadFailed && (
        <p
          role="alert"
          className="rounded-xl border border-destructive p-4 text-sm text-destructive font-body"
        >
          No se pudieron actualizar las tarifas y podrían haber cambiado. Guarda
          lo que tengas escrito y recarga la página.
        </p>
      )}
      <section aria-labelledby="tarifas" className="space-y-4">
        <div>
          <h2
            id="tarifas"
            className="font-display text-2xl font-semibold text-primary"
          >
            Tarifas por trayecto
          </h2>
          <p className="text-sm text-muted-foreground font-body mt-1">
            En pesos. Cópialas del tarifario de Servientrega. La tarifa por kilo
            de caja pesada no está publicada: el valor inicial es una estimación
            y debes cotizarla. Deja vacíos los dos valores de caja pesada si el
            trayecto no las admite.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card divide-y divide-border">
          {config.zones.map(({ zone, ...tariff }) => (
            <div key={zone} className="p-4 space-y-3">
              <h3 className="font-body font-semibold">{ZONE_LABELS[zone]}</h3>
              <NumbersForm
                name={`tarifa ${ZONE_LABELS[zone].toLowerCase()}`}
                fields={TARIFF_FIELDS}
                values={tariff}
                onSave={(values) =>
                  updateZone(zone, values as ShippingZoneTariff)
                }
              />
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="ajustes" className="space-y-4">
        <h2
          id="ajustes"
          className="font-display text-2xl font-semibold text-primary"
        >
          Ajustes del cálculo
        </h2>
        <div className="rounded-2xl border border-border bg-card p-4">
          <NumbersForm
            name="ajustes del cálculo"
            fields={SETTINGS_FIELDS}
            values={config.settings}
            onSave={(values) => updateSettings(values as ShippingSettings)}
          />
        </div>
      </section>
    </>
  );
}

export default function AdminShipping() {
  return (
    <div className="p-6 lg:p-10 max-w-3xl mx-auto space-y-10">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-primary">
          Envíos
        </h1>
        <p className="text-sm text-muted-foreground font-body mt-1">
          El envío se calcula por caja: cada espejo viaja en la suya y se cobra
          el mayor entre su peso y el que resulta de sus medidas, según el
          trayecto. Las medidas de la caja se cargan en cada producto.
        </p>
      </div>
      <Destinations />
      <Formula />
    </div>
  );
}
