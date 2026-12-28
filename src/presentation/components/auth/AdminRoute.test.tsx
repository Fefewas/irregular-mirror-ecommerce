import { act, cleanup, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setAdminToken } from "../../../infrastructure/storage/session";
import { apiFetch } from "../../../infrastructure/http/client";
import { fakeToken } from "../../../test/fakeToken";
import AdminRoute from "./AdminRoute";
import { renderWithServices } from "../../../test/renderWithServices";

function renderGuard() {
  renderWithServices(
    <MemoryRouter initialEntries={["/admin"]}>
      <Routes>
        <Route path="/admin" element={<AdminRoute>panel</AdminRoute>} />
        <Route path="/admin/login" element="login" />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("AdminRoute", () => {
  it("redirige al login sin sesión", () => {
    renderGuard();
    expect(screen.getByText("login")).toBeTruthy();
  });

  it.each([fakeToken(-60), "no-es-un-jwt"])(
    "redirige con un token vencido o inválido",
    (token) => {
      setAdminToken(token);
      renderGuard();
      expect(screen.getByText("login")).toBeTruthy();
    },
  );

  it("acepta un token recién emitido aunque el reloj local esté adelantado", () => {
    const iat = Math.floor(Date.now() / 1000) - 7200;
    setAdminToken(`h.${btoa(JSON.stringify({ iat, exp: iat + 3600 }))}.s`);
    renderGuard();
    expect(screen.getByText("panel")).toBeTruthy();
  });

  it("muestra el panel y cierra la sesión si la API responde 401", async () => {
    setAdminToken(fakeToken(3600));
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        Response.json({ message: "Token invalido." }, { status: 401 }),
      );
    vi.stubGlobal("fetch", fetchMock);
    renderGuard();
    expect(screen.getByText("panel")).toBeTruthy();

    await act(async () => {
      await expect(apiFetch("/orders", { auth: true })).rejects.toThrow(
        "Token invalido.",
      );
    });

    const headers = fetchMock.mock.calls[0][1]?.headers as Headers;
    expect(headers.get("Authorization")).toMatch(/^Bearer /);
    expect(screen.getByText("login")).toBeTruthy();
  });
});
