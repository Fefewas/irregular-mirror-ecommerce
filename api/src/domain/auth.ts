import type { StringValue } from "ms";

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface AuthenticatedUser {
  username: string;
  role: "admin";
}

export interface LoginResult {
  token: string;
  expiresIn: StringValue;
}
