import { useState, type SetStateAction } from "react";

/**
 * Borrador editable de un formulario en un diálogo. Se rehace al cambiar el
 * registro o al abrir y cerrar, durante el render y no en un efecto.
 */
export function useDraft<S, T>(source: S, open: boolean, create: (source: S) => T) {
  const [draft, setDraft] = useState(() => ({
    source,
    open,
    value: create(source),
  }));

  if (draft.source !== source || draft.open !== open) {
    setDraft({ source, open, value: create(source) });
  }

  const setValue = (next: SetStateAction<T>) =>
    setDraft((previous) => ({
      ...previous,
      value:
        typeof next === "function"
          ? (next as (value: T) => T)(previous.value)
          : next,
    }));

  return [draft.value, setValue] as const;
}
