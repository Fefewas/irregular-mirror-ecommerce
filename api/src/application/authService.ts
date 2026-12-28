import type { LoginCredentials, LoginResult } from "../domain/auth";
import { DomainError } from "../domain/errors";
import type { TokenService } from "./ports/services";

export class AuthService {
  constructor(
    private readonly admin: LoginCredentials,
    private readonly tokens: TokenService,
  ) {}

  async login({ username, password }: LoginCredentials): Promise<LoginResult> {
    if (username !== this.admin.username || password !== this.admin.password) {
      throw new DomainError(
        401,
        "INVALID_CREDENTIALS",
        "Usuario o contraseña incorrectos.",
      );
    }
    return this.tokens.issue({ username, role: "admin" });
  }
}
