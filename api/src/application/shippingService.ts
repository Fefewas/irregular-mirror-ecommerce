import { notFound } from "../domain/errors";
import type { ShippingRateRow } from "../domain/shipping";
import type { ShippingRateRepository } from "./ports/repositories";

export class ShippingService {
  constructor(private readonly rates: ShippingRateRepository) {}

  async getAll(): Promise<ShippingRateRow[]> {
    const rates = await this.rates.findAll();
    // El orden de la base depende de su configuración regional.
    return rates.sort((a, b) => a.department.localeCompare(b.department, "es"));
  }

  async updateCost(
    department: string,
    cost: number | null,
  ): Promise<ShippingRateRow> {
    const rate = await this.rates.updateCost(department, cost);
    if (!rate) {
      throw notFound("DEPARTMENT_NOT_FOUND", "Departamento no encontrado.");
    }
    return rate;
  }
}
