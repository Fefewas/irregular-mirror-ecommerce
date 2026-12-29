import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { services } from "../main/container";
import { ServicesContext } from "../presentation/services";

export function renderWithServices(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ServicesContext value={services}>{ui}</ServicesContext>
    </QueryClientProvider>,
  );
}
