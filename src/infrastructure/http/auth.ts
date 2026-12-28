import type { AuthGateway } from "../../application/ports";
import type {
  LoginCredentials,
  LoginResult,
} from "../../domain/auth";
import type { ApiResponse } from "./apiResponse";
import { apiFetch } from "./client";

export const authGateway: AuthGateway = {
  login(data: LoginCredentials) {
    return apiFetch<ApiResponse<LoginResult>>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }).then((response) => response.data);
  },
};
