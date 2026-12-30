import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setAdminToken } from "../../../infrastructure/storage/session";
import { fakeToken } from "../../../test/fakeToken";
import { renderWithServices } from "../../../test/renderWithServices";
import ProductFormDialog from "./ProductFormDialog";

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  setAdminToken(fakeToken(3600));
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

async function upload(response: Response) {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  renderWithServices(
    <ProductFormDialog
      open
      onOpenChange={() => {}}
      product={null}
      categories={[]}
      onSave={vi.fn()}
    />,
  );
  await userEvent.upload(
    screen.getByLabelText("Subir imágenes"),
    new File(["x"], "foto.png", { type: "image/png" }),
  );
  return fetchMock;
}

const images = () =>
  screen
    .queryAllByRole<HTMLImageElement>("img", { name: /^Foto/ })
    .map((image) => image.src);

describe("subida de imágenes", () => {
  it("envía el archivo como multipart autenticado y añade la URL", async () => {
    const fetchMock = await upload(
      Response.json({ success: true, data: { url: "https://cdn.test/a.png" } }),
    );

    await vi.waitFor(() => expect(images()).toEqual(["https://cdn.test/a.png"]));
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/products/upload-image");
    const headers = init?.headers as Headers;
    expect(headers.get("Authorization")).toMatch(/^Bearer /);
    // El navegador pone el Content-Type con el separador de multipart.
    expect(headers.has("Content-Type")).toBe(false);
    expect((init?.body as FormData).get("image")).toBeInstanceOf(File);
  });

  it("muestra el error de la API y no toca las imágenes", async () => {
    await upload(
      Response.json(
        { error: { message: "La imagen excede el límite de 5 MB." } },
        { status: 413 },
      ),
    );

    expect((await screen.findByRole("alert")).textContent).toContain("5 MB");
    expect(images()).toEqual([]);
  });
});

it("agrega fotos por dirección, elige la principal, quita y guarda el orden", async () => {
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
  const url = screen.getByLabelText(/agregar por dirección/);
  await userEvent.type(url, "foto.jpg{Enter}");
  expect(screen.getByRole("alert").textContent).toContain("https://");
  await userEvent.clear(url);
  for (const name of ["a", "b", "c"]) {
    await userEvent.type(url, `https://img.test/${name}.jpg{Enter}`);
  }
  expect(onSave).not.toHaveBeenCalled(); // Enter agrega, no guarda

  await userEvent.click(
    screen.getByRole("button", { name: "Usar como principal la imagen 3" }),
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Mover después la imagen 2" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Quitar la imagen 3" }));
  const expected = ["https://img.test/c.jpg", "https://img.test/b.jpg"];
  expect(images()).toEqual(expected);

  await userEvent.type(screen.getByLabelText("Nombre *"), "Ola");
  await userEvent.type(screen.getByLabelText("Precio (COP) *"), "1000");
  await userEvent.click(screen.getByRole("button", { name: "Crear producto" }));
  expect(onSave.mock.calls[0][0]).toMatchObject({ images: expected, slug: "ola" });
});

it("al guardar incluye la dirección escrita y no deja pasar una inválida", async () => {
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
  await userEvent.type(screen.getByLabelText("Nombre *"), "Ola");
  await userEvent.type(screen.getByLabelText("Precio (COP) *"), "1000");
  const url = screen.getByLabelText(/agregar por dirección/);
  const create = screen.getByRole("button", { name: "Crear producto" });
  await userEvent.type(url, "foto.jpg");
  await userEvent.click(create);
  expect(onSave).not.toHaveBeenCalled();
  expect(screen.getByRole("alert").textContent).toContain("https://");
  expect(document.activeElement).toBe(url);

  await userEvent.clear(url);
  await userEvent.type(url, "https://img.test/a.jpg");
  await userEvent.click(create);
  expect(onSave.mock.calls[0][0]).toMatchObject({
    images: ["https://img.test/a.jpg"],
  });
  expect(Object.keys(onSave.mock.calls[0][0])).not.toContain("imageUrl");
});
