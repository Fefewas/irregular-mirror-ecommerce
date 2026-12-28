import type { LoginCredentials } from "../domain/auth";
import type { AuthGateway, SessionStore } from "./ports";

export function createSignIn(auth: AuthGateway, session: SessionStore) {
  return async (credentials: LoginCredentials): Promise<void> => {
    const { token } = await auth.login(credentials);
    session.save(token);
  };
}
