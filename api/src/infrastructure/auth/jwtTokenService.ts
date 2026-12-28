import jwt from "jsonwebtoken";
import type { StringValue } from "ms";
import type { TokenService } from "../../application/ports/services";
import type { AuthenticatedUser, LoginResult } from "../../domain/auth";

export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: StringValue,
  ) {}

  issue({ username, role }: AuthenticatedUser): LoginResult {
    const token = jwt.sign({ username, role }, this.secret, {
      algorithm: "HS256",
      expiresIn: this.expiresIn,
    });
    return { token, expiresIn: this.expiresIn };
  }

  verify(token: string): AuthenticatedUser | null {
    try {
      const payload = jwt.verify(token, this.secret, {
        algorithms: ["HS256"],
      });
      if (
        typeof payload === "string" ||
        typeof payload.username !== "string" ||
        payload.role !== "admin"
      ) {
        return null;
      }
      return { username: payload.username, role: "admin" };
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) return null;
      throw error;
    }
  }
}
