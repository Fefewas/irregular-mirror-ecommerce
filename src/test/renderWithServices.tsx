import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { services } from "../main/container";
import { ServicesContext } from "../presentation/services";

export function renderWithServices(ui: ReactNode) {
  return render(<ServicesContext value={services}>{ui}</ServicesContext>);
}
