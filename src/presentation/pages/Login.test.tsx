import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getAdminToken } from "../../infrastructure/storage/session";
import { fakeToken } from "../../test/fakeToken";
import Login from "./Login";
import { renderWithServices } from "../../test/renderWithServices";

async function submitLogin(response: Response) {
  vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockResolvedValue(response));
  renderWithServices(
    <MemoryRouter initialEntries={["/admin/login"]}>
      <Routes>
        <Route path="/admin/login" element={<Login />} />
        <Route path="/admin" element="panel" />
      </Routes>
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Username"), "admin");
  await user.type(screen.getByLabelText("Password"), "clave-de-prueba");
  await user.click(screen.getByRole("button", { name: "Log in" }));
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("Login", () => {
  it("muestra el error y no crea sesión con credenciales inválidas", async () => {
    await submitLogin(
      Response.json(
        { error: { message: "Usuario o contraseña incorrectos." } },
        { status: 401 },
      ),
    );

    expect(
      await screen.findByText("Usuario o contraseña incorrectos."),
    ).toBeTruthy();
    expect(getAdminToken()).toBeNull();
  });

  it("guarda el token y entra al panel", async () => {
    const token = fakeToken(3600);
    await submitLogin(
      Response.json({ success: true, data: { token, expiresIn: "1h" } }),
    );

    expect(await screen.findByText("panel")).toBeTruthy();
    expect(getAdminToken()).toBe(token);
  });
});
