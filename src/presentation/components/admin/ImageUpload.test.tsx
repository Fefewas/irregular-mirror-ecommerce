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

const images = () => screen.getByLabelText<HTMLTextAreaElement>(/Imágenes \(una URL/);

describe("subida de imágenes", () => {
  it("envía el archivo como multipart autenticado y añade la URL", async () => {
    const fetchMock = await upload(
      Response.json({ success: true, data: { url: "https://cdn.test/a.png" } }),
    );

    await vi.waitFor(() => expect(images().value).toBe("https://cdn.test/a.png"));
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
    expect(images().value).toBe("");
  });
});
