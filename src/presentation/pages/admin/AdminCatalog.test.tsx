import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CategoryFormDialog from "../../components/admin/CategoryFormDialog";
import type { Category, Product } from "../../../domain/catalog";
import ProductFormDialog from "../../components/admin/ProductFormDialog";
import { renderWithServices } from "../../../test/renderWithServices";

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
    renderWithServices(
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
    await user.type(screen.getByLabelText("Precio (COP) *"), "1000");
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

describe("caja para envío", () => {
  async function fill(values: Record<string, string>) {
    const onSave = vi.fn().mockResolvedValue(undefined);
    renderWithServices(
      <ProductFormDialog
        open
        onOpenChange={() => {}}
        product={null}
        categories={[]}
        onSave={onSave}
      />,
    );
    const user = userEvent.setup();
    await user.type(screen.getAllByRole("textbox")[0], "Espejo");
    await user.type(screen.getByLabelText("Precio (COP) *"), "1000");
    for (const [label, value] of Object.entries(values)) {
      await user.type(screen.getByLabelText(label), value);
    }
    await user.click(screen.getByRole("button", { name: "Crear producto" }));
    return onSave;
  }

  it("envía las cuatro medidas como números", async () => {
    const onSave = await fill({
      "Largo (cm)": "90",
      "Ancho (cm)": "70",
      "Alto (cm)": "12.5",
      "Peso con empaque (kg)": "10",
    });
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        package_length_cm: 90,
        package_width_cm: 70,
        package_height_cm: 12.5,
        package_weight_kg: 10,
      }),
    );
  });

  it("no guarda una caja a medias", async () => {
    expect(await fill({ "Largo (cm)": "90" })).not.toHaveBeenCalled();
  });
});

describe("stock al editar un producto", () => {
  const product = {
    id: "p1",
    name: "Espejo Ola",
    slug: "espejo-ola",
    price: 100000,
    stock: 10,
    images: [],
  } as unknown as Product;

  async function save(newStock?: string) {
    const onSave = vi.fn().mockResolvedValue(undefined);
    renderWithServices(
      <ProductFormDialog
        open
        onOpenChange={() => {}}
        product={product}
        categories={[]}
        onSave={onSave}
      />,
    );
    const user = userEvent.setup();
    if (newStock !== undefined) {
      const stock = screen.getByLabelText("Stock");
      await user.clear(stock);
      await user.type(stock, newStock);
    }
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    return onSave.mock.calls[0][0];
  }

  it("no envía el stock si no se cambió", async () => {
    const payload = await save();
    expect(payload).not.toHaveProperty("stock");
    expect(payload).not.toHaveProperty("expected_stock");
  });

  it("al cambiarlo envía también la cantidad que se estaba viendo", async () => {
    expect(await save("15")).toMatchObject({ stock: 15, expected_stock: 10 });
  });
});
