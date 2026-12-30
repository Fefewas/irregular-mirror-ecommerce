import type { ProductWithCategory } from "../domain/catalog";
import { notFound } from "../domain/errors";
import { assertOrderable, quantitiesByProduct } from "../domain/order";
import {
  quoteShipping,
  shippingUnavailable,
  type ShippingQuoteInput,
  type ShippingRateRow,
  type ShippingSettings,
  type ShippingZoneName,
  type ShippingZoneRow,
  type UpdateShippingZoneInput,
} from "../domain/shipping";
import type { ProductRepository, ShippingRepository } from "./ports/repositories";

export class ShippingService {
  constructor(
    private readonly shipping: ShippingRepository,
    private readonly products: ProductRepository,
  ) {}

  async getAll(): Promise<ShippingRateRow[]> {
    const rates = await this.shipping.findAll();
    // El orden de la base depende de su configuración regional.
    return rates.sort((a, b) => a.department.localeCompare(b.department, "es"));
  }

  async updateDepartmentZone(
    department: string,
    zone: ShippingZoneName | null,
  ): Promise<ShippingRateRow> {
    const rate = await this.shipping.updateDepartmentZone(department, zone);
    if (!rate) {
      throw notFound("DEPARTMENT_NOT_FOUND", "Departamento no encontrado.");
    }
    return rate;
  }

  async getSettings(): Promise<{
    zones: ShippingZoneRow[];
    settings: ShippingSettings;
  }> {
    const [zones, settings] = await Promise.all([
      this.shipping.findZones(),
      this.shipping.findSettings(),
    ]);
    return { zones, settings };
  }

  async updateZone(
    zone: ShippingZoneName,
    data: UpdateShippingZoneInput,
  ): Promise<ShippingZoneRow> {
    return this.shipping.updateZone(zone, data);
  }

  async updateSettings(data: ShippingSettings): Promise<ShippingSettings> {
    return this.shipping.updateSettings(data);
  }

  /** Cotización pública, antes de crear el pedido. */
  async quote({ department, items }: ShippingQuoteInput): Promise<number> {
    const quantities = quantitiesByProduct(items);
    const products = await this.products.findByIds([...quantities.keys()]);
    const productsById = new Map(products.map((item) => [item.id, item]));
    assertOrderable(quantities, productsById);
    return this.quoteProducts(department, quantities, productsById);
  }

  /** Mismo cálculo con productos ya consultados y validados. */
  async quoteProducts(
    department: string,
    quantities: Map<string, number>,
    productsById: Map<string, ProductWithCategory>,
  ): Promise<number> {
    const rate = await this.shipping.findByDepartment(department);
    if (!rate?.zone) throw shippingUnavailable();
    const { zones, settings } = await this.getSettings();
    const zone = zones.find((item) => item.zone === rate.zone);
    if (!zone) throw shippingUnavailable();

    const lines = [...productsById.values()].map((product) => ({
      product,
      quantity: quantities.get(product.id) ?? 0,
    }));
    return quoteShipping(lines, zone, settings);
  }
}
