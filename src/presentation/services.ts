import { createContext, useContext } from "react";
import type { AppServices } from "../application/services";

export const ServicesContext = createContext<AppServices | null>(null);

export function useServices(): AppServices {
  const services = useContext(ServicesContext);
  if (!services) throw new Error("Falta ServicesContext en el árbol.");
  return services;
}
