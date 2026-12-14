import "server-only";
import {
  DEFAULT_ENERGY_TIPS,
  type EnergyTipTemplate,
} from "@/lib/ai/fallback/insight";
import { DEFAULT_CONSTANTS, type EngineConstants } from "@/lib/engine/engine";
import { createAnonClient } from "@/lib/supabase/server";

export interface PublicCmsPayload {
  recoveryProtocols: Record<string, unknown>[];
  caffeinePresets: Record<string, unknown>[];
  scenarios: Record<string, unknown>[];
  energyTips: EnergyTipTemplate[];
  engineConstants: Partial<EngineConstants>;
  updatedAt: string;
}

/**
 * Mengambil seluruh data CMS aktif (is_active = true) + engine_constants via anon client
 * sehingga kebijakan RLS publik tetap berlaku (BACKEND.md 7.4).
 */
export async function getPublicCmsData(): Promise<PublicCmsPayload> {
  const supabase = createAnonClient();

  const [protocolsRes, caffeineRes, scenariosRes, tipsRes, configRes] =
    await Promise.all([
      supabase
        .from("cms_recovery_protocols")
        .select(
          "id, title, category, sensor_type, duration_sec, energy_boost, steps, is_active, sort_order, updated_at",
        )
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("cms_caffeine_presets")
        .select("id, name, caffeine_mg, icon_name, is_active, sort_order, updated_at")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("cms_scenarios")
        .select("id, slug, name, description, payload, is_active, sort_order, updated_at")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("cms_energy_tips")
        .select("id, zone, factor, template, action, is_active, updated_at")
        .eq("is_active", true)
        .order("zone", { ascending: true }),
      supabase
        .from("app_config")
        .select("key, value, updated_at")
        .eq("key", "engine_constants")
        .maybeSingle(),
    ]);

  if (
    protocolsRes.error ||
    caffeineRes.error ||
    scenariosRes.error ||
    tipsRes.error ||
    configRes.error
  ) {
    throw new Error("CMS_FETCH_FAILED");
  }

  const recoveryProtocols = (protocolsRes.data ?? []) as Record<string, unknown>[];
  const caffeinePresets = (caffeineRes.data ?? []) as Record<string, unknown>[];
  const scenarios = (scenariosRes.data ?? []) as Record<string, unknown>[];
  const energyTips = (tipsRes.data ?? []) as EnergyTipTemplate[];

  const rawConstants = configRes.data?.value;
  const engineConstants: Partial<EngineConstants> =
    rawConstants && typeof rawConstants === "object" && !Array.isArray(rawConstants)
      ? (rawConstants as Partial<EngineConstants>)
      : { ...DEFAULT_CONSTANTS };

  const timestamps: string[] = [
    ...recoveryProtocols,
    ...caffeinePresets,
    ...scenarios,
    ...(tipsRes.data ?? []),
    ...(configRes.data ? [configRes.data] : []),
  ]
    .map((row) => (row as { updated_at?: unknown }).updated_at)
    .filter((v): v is string => typeof v === "string" && v.length > 0);

  const updatedAt =
    timestamps.length > 0
      ? timestamps.sort().at(-1)!
      : new Date().toISOString();

  return {
    recoveryProtocols,
    caffeinePresets,
    scenarios,
    energyTips,
    engineConstants,
    updatedAt,
  };
}

/**
 * Mengambil template cms_energy_tips aktif untuk fallback lokal insight.
 * Jika DB gagal diakses, diam-diam kembali ke DEFAULT_ENERGY_TIPS agar AI tidak pernah gagal.
 */
export async function getActiveEnergyTipsSafe(): Promise<EnergyTipTemplate[]> {
  try {
    const supabase = createAnonClient();
    const { data, error } = await supabase
      .from("cms_energy_tips")
      .select("zone, factor, template, action, is_active")
      .eq("is_active", true);

    if (error || !Array.isArray(data) || data.length === 0) {
      return DEFAULT_ENERGY_TIPS;
    }
    return data as EnergyTipTemplate[];
  } catch {
    return DEFAULT_ENERGY_TIPS;
  }
}
