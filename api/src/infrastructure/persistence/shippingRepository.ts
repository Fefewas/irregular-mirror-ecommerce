import type { SupabaseClient } from "@supabase/supabase-js";
import type { ShippingRepository } from "../../application/ports/repositories";
import type {
  ShippingRateRow,
  ShippingSettings,
  ShippingZoneName,
  ShippingZoneRow,
  UpdateShippingZoneInput,
} from "../../domain/shipping";
import type { Database } from "./database.types";

const RATE_COLUMNS = "department, zone, updated_at";
const SETTINGS_COLUMNS =
  "light_max_kg, light_factor, heavy_factor, insurance_pct, light_insurance_min, heavy_insurance_min, packing_cost, margin_pct, rounding, max_side_cm, max_weight_kg";

export class SupabaseShippingRepository implements ShippingRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async findAll(): Promise<ShippingRateRow[]> {
    const { data, error } = await this.supabase
      .from("shipping_rates")
      .select(RATE_COLUMNS);
    if (error) throw error;
    return data;
  }

  async findByDepartment(department: string): Promise<ShippingRateRow | null> {
    const { data, error } = await this.supabase
      .from("shipping_rates")
      .select(RATE_COLUMNS)
      .eq("department", department)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async updateDepartmentZone(
    department: string,
    zone: ShippingZoneName | null,
  ): Promise<ShippingRateRow | null> {
    const { data, error } = await this.supabase
      .from("shipping_rates")
      .update({ zone, updated_at: new Date().toISOString() })
      .eq("department", department)
      .select(RATE_COLUMNS)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async findZones(): Promise<ShippingZoneRow[]> {
    const { data, error } = await this.supabase
      .from("shipping_zones")
      .select("*")
      .order("first_kg");
    if (error) throw error;
    return data;
  }

  async updateZone(
    zone: ShippingZoneName,
    payload: UpdateShippingZoneInput,
  ): Promise<ShippingZoneRow> {
    const { data, error } = await this.supabase
      .from("shipping_zones")
      .update(payload)
      .eq("zone", zone)
      .select("*")
      .single();
    if (error) throw error;
    return data;
  }

  async findSettings(): Promise<ShippingSettings> {
    const { data, error } = await this.supabase
      .from("shipping_settings")
      .select(SETTINGS_COLUMNS)
      .single();
    if (error) throw error;
    return data;
  }

  async updateSettings(payload: ShippingSettings): Promise<ShippingSettings> {
    const { data, error } = await this.supabase
      .from("shipping_settings")
      .update(payload)
      .eq("id", true)
      .select(SETTINGS_COLUMNS)
      .single();
    if (error) throw error;
    return data;
  }
}
