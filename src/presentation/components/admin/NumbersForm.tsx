import { useId, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { parseDecimal, parsePesos } from "../../../domain/shipping";
import { errorMessage } from "../../lib/errorMessage";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

export type NumberField<K extends string> = {
  key: K;
  label: string;
  hint?: string;
  /** Por defecto, pesos. */
  kind?: "pesos" | "optional-pesos" | "decimal";
};

type NumbersFormProps<K extends string> = {
  /** Nombre de lo que se edita, para el botón y los avisos. */
  name: string;
  fields: NumberField<K>[];
  values: Record<K, number | null>;
  onSave: (values: Record<K, number | null>) => Promise<void>;
};

const toText = (value: number | null) =>
  value === null ? "" : String(value).replace(".", ",");

function parse(text: string, kind: NumberField<string>["kind"]) {
  if (kind === "decimal") return parseDecimal(text);
  const pesos = parsePesos(text);
  return pesos === null && kind !== "optional-pesos" ? undefined : pesos;
}

/** Formulario de números que se guardan juntos. */
export default function NumbersForm<K extends string>({
  name,
  fields,
  values,
  onSave,
}: NumbersFormProps<K>) {
  // Solo lo escrito y sin guardar: si llegan otros valores, lo demás se actualiza.
  const [edits, setEdits] = useState<Partial<Record<K, string>>>({});
  const [saving, setSaving] = useState(false);
  const id = useId();

  const rows = fields.map((field) => {
    const text = edits[field.key] ?? toText(values[field.key]);
    return { ...field, text, value: parse(text, field.kind) };
  });
  const invalid = rows.some((row) => row.value === undefined);
  const changed = rows.some((row) => row.value !== values[row.key]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (invalid) return;
    setSaving(true);
    try {
      await onSave(
        Object.fromEntries(rows.map((row) => [row.key, row.value])) as Record<
          K,
          number | null
        >,
      );
      setEdits({});
      toast.success(`${name}: cambios guardados.`);
    } catch (error) {
      toast.error(errorMessage(error, "No se pudieron guardar los cambios."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        {rows.map(({ key, label, hint, kind, text, value }) => {
          const fieldId = `${id}-${key}`;
          const bad = value === undefined;
          return (
            <div key={key}>
              <Label htmlFor={fieldId}>{label}</Label>
              <Input
                id={fieldId}
                // El teclado decimal de iOS no trae el signo menos.
                inputMode={kind === "decimal" ? "text" : "numeric"}
                autoComplete="off"
                disabled={saving}
                value={text}
                onChange={(e) =>
                  setEdits((prev) => ({ ...prev, [key]: e.target.value }))
                }
                aria-invalid={bad}
                aria-describedby={bad || hint ? `${fieldId}-help` : undefined}
                className="mt-1.5 rounded-xl"
              />
              {(bad || hint) && (
                <p
                  id={`${fieldId}-help`}
                  className={`mt-1 text-xs font-body ${bad ? "text-destructive" : "text-muted-foreground"}`}
                >
                  {!bad
                    ? hint
                    : kind === "decimal"
                      ? "Escribe un número, por ejemplo 1,5."
                      : "Escribe pesos sin decimales, por ejemplo 25000. Máximo 10.000.000."}
                </p>
              )}
            </div>
          );
        })}
      </div>
      <Button
        type="submit"
        variant="outline"
        aria-label={`Guardar ${name}`}
        disabled={saving || invalid || !changed}
      >
        {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
        Guardar
      </Button>
    </form>
  );
}
