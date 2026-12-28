import { describe, expect, it, vi } from "vitest";
import { categoryGateway } from "./categories";
import { ApiError } from "./client";
import { productGateway } from "./products";

function stubFetch(response: Response) {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("servicios del catálogo", () => {
  it("serializa solo los filtros definidos", async () => {
    const fetchMock = stubFetch(Response.json({ success: true, data: [] }));

    await productGateway.list({ featured: false, shape: "clásico" });

    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://api.test/api/products?shape=cl%C3%A1sico&featured=false",
    );
  });

  it("propaga el mensaje y el estado de un error de la API", async () => {
    stubFetch(
      Response.json({ error: { message: "Fallo controlado" } }, { status: 500 }),
    );

    await expect(productGateway.list()).rejects.toEqual(
      new ApiError(500, "Fallo controlado"),
    );
  });

  it("traduce una respuesta que no es JSON", async () => {
    stubFetch(new Response("<html>Bad gateway</html>", { status: 502 }));

    await expect(productGateway.list()).rejects.toEqual(
      new ApiError(
        502,
        "El servidor no respondió correctamente. Intenta nuevamente.",
      ),
    );
  });

  it("acepta la respuesta 204 sin cuerpo al borrar una categoría", async () => {
    const fetchMock = stubFetch(new Response(null, { status: 204 }));

    await expect(categoryGateway.remove("c1")).resolves.toBeUndefined();
    expect(fetchMock.mock.calls[0][1]?.method).toBe("PATCH");
  });
});
