import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CategoryFormDialog from "../../components/admin/CategoryFormDialog";
import type { Category } from "../../../domain/catalog";
import ProductFormDialog from "../../components/admin/ProductFormDialog";

// jsdom no implementa ResizeObserver y Radix Switch lo necesita.
beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(cleanup);

describe("formularios del catálogo", () => {
  it("envía category_id null, no una cadena vacía, sin categoría", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <ProductFormDialog
        open
        onOpenChange={() => {}}
        product={null}
        categories={[]}
        onSave={onSave}
      />,
    );
    const user = userEvent.setup();
    const [name] = screen.getAllByRole("textbox");
    await user.type(name, "Espejo Ñandú");
    await user.type(screen.getAllByRole("spinbutton")[0], "1000");
    await user.click(screen.getByRole("button", { name: "Crear producto" }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: "espejo-nandu",
        price: 1000,
        category_id: null,
        compare_at_price: null,
        weight: null,
        images: [],
      }),
    );
  });

  it("no se cierra por sí solo al guardar: lo decide quien sabe si hubo éxito", async () => {
    const onOpenChange = vi.fn();
    render(
      <CategoryFormDialog
        open
        onOpenChange={onOpenChange}
        category={null}
        onSave={vi.fn().mockResolvedValue(undefined)}
      />,
    );
    const user = userEvent.setup();
    await user.type(screen.getAllByRole("textbox")[0], "Redondos");
    await user.click(screen.getByRole("button", { name: "Crear categoría" }));

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("al reabrir descarta lo escrito y carga el registro elegido", async () => {
    const category = { id: "c1", name: "Redondos", slug: "redondos" } as Category;
    const dialog = (open: boolean, value: Category | null) => (
      <CategoryFormDialog
        open={open}
        onOpenChange={() => {}}
        category={value}
        onSave={vi.fn()}
      />
    );
    const nameField = () => screen.getAllByRole<HTMLInputElement>("textbox")[0];
    const view = render(dialog(true, null));
    const user = userEvent.setup();
    await user.type(nameField(), "Borrador");

    view.rerender(dialog(false, null));
    view.rerender(dialog(true, category));
    expect(nameField().value).toBe("Redondos");

    view.rerender(dialog(true, null));
    expect(nameField().value).toBe("");
  });
});
