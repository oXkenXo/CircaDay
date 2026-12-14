import "server-only";
import { z } from "zod";
import {
  appConfigPatchSchema,
  cmsCaffeinePresetCreateSchema,
  cmsCaffeinePresetPatchSchema,
  cmsEnergyTipCreateSchema,
  cmsEnergyTipPatchSchema,
  cmsRecoveryProtocolCreateSchema,
  cmsRecoveryProtocolPatchSchema,
  type CmsResource,
  cmsResourceSchema,
  cmsScenarioCreateSchema,
  cmsScenarioPatchSchema,
} from "@/lib/schemas/cms";
import { invalidateAppConfigCache } from "@/lib/server/config";
import { ApiError, validationErrorFromZod } from "@/lib/server/errors";
import { logAudit } from "@/lib/server/log";
import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/supabase/database.types";

const RESOURCE_TABLE = {
  "recovery-protocols": "cms_recovery_protocols",
  "caffeine-presets": "cms_caffeine_presets",
  scenarios: "cms_scenarios",
  "energy-tips": "cms_energy_tips",
  "app-config": "app_config",
} as const satisfies Record<CmsResource, keyof Database["public"]["Tables"]>;

const CREATE_SCHEMAS = {
  "recovery-protocols": cmsRecoveryProtocolCreateSchema,
  "caffeine-presets": cmsCaffeinePresetCreateSchema,
  scenarios: cmsScenarioCreateSchema,
  "energy-tips": cmsEnergyTipCreateSchema,
} as const;

const PATCH_SCHEMAS = {
  "recovery-protocols": cmsRecoveryProtocolPatchSchema,
  "caffeine-presets": cmsCaffeinePresetPatchSchema,
  scenarios: cmsScenarioPatchSchema,
  "energy-tips": cmsEnergyTipPatchSchema,
} as const;

const uuidSchema = z.string().uuid("Parameter id harus berupa UUID yang valid");

export function parseCmsResource(raw: string): CmsResource {
  const parsed = cmsResourceSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(404, "NOT_FOUND", "Resource CMS tidak ditemukan.");
  }
  return parsed.data;
}

export async function listCmsResource(
  resource: CmsResource,
  includeInactive: boolean,
) {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const table = RESOURCE_TABLE[resource];

  let query = supabase.from(table).select("*");

  if (resource === "app-config") {
    query = query.order("key", { ascending: true });
  } else {
    if (!includeInactive) {
      query = query.eq("is_active", true);
    }
    if (resource === "energy-tips") {
      query = query.order("zone", { ascending: true }).order("factor", { ascending: true });
    } else {
      query = query.order("sort_order", { ascending: true });
    }
  }

  const { data, error } = await query;
  if (error) {
    throw new Error("CMS_LIST_FAILED");
  }

  return { resource, items: data ?? [] };
}

export async function createCmsResource(
  resource: CmsResource,
  body: unknown,
  actorId: string,
  ipHash: string,
) {
  if (resource === "app-config") {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "Gunakan PATCH untuk mengubah konfigurasi app-config.",
    );
  }

  const schema = CREATE_SCHEMAS[resource];
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw validationErrorFromZod(parsed.error);
  }

  const supabase = (await createClient()) as unknown as SupabaseClient;
  const table = RESOURCE_TABLE[resource];
  const { data, error } = await supabase
    .from(table)
    .insert(parsed.data as Record<string, unknown>)
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new ApiError(400, "VALIDATION_ERROR", "Data dengan kunci unik tersebut sudah ada.");
    }
    throw new Error("CMS_CREATE_FAILED");
  }

  await logAudit({
    action: "cms.create",
    status: "OK",
    actor_id: actorId,
    ip_hash: ipHash,
    metadata: {
      resource,
      fields: Object.keys(parsed.data),
    },
  });

  return { item: data };
}

export async function updateCmsResource(
  resource: CmsResource,
  body: unknown,
  actorId: string,
  ipHash: string,
) {
  const supabase = await createClient();

  if (resource === "app-config") {
    const parsed = appConfigPatchSchema.safeParse(body);
    if (!parsed.success) {
      throw validationErrorFromZod(parsed.error);
    }

    const updatePayload: {
      value: NonNullable<Json>;
      updated_by: string;
      description?: string;
    } = {
      value: parsed.data.value as NonNullable<Json>,
      updated_by: actorId,
    };
    if (parsed.data.description !== undefined) {
      updatePayload.description = parsed.data.description;
    }

    const { data, error } = await supabase
      .from("app_config")
      .upsert(
        {
          key: parsed.data.key,
          ...updatePayload,
        },
        { onConflict: "key" },
      )
      .select("*")
      .single();

    if (error) {
      throw new Error("APP_CONFIG_UPDATE_FAILED");
    }

    invalidateAppConfigCache();

    await logAudit({
      action: "config.update",
      status: "OK",
      actor_id: actorId,
      ip_hash: ipHash,
      metadata: {
        resource: "app-config",
        key: parsed.data.key,
        fields: Object.keys(updatePayload),
      },
    });

    return { item: data };
  }

  const schema = PATCH_SCHEMAS[resource];
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw validationErrorFromZod(parsed.error);
  }

  const { id, ...changes } = parsed.data;
  const changedFields = Object.keys(changes).filter(
    (k) => (changes as Record<string, unknown>)[k] !== undefined,
  );
  if (changedFields.length === 0) {
    throw new ApiError(400, "VALIDATION_ERROR", "Tidak ada field yang diubah.");
  }

  const table = RESOURCE_TABLE[resource];
  const { data, error } = await (supabase as unknown as SupabaseClient)
    .from(table)
    .update(changes as Record<string, unknown>)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      throw new ApiError(400, "VALIDATION_ERROR", "Nilai unik bentrok dengan data lain.");
    }
    throw new Error("CMS_UPDATE_FAILED");
  }

  if (!data) {
    throw new ApiError(404, "NOT_FOUND", "Data CMS tidak ditemukan.");
  }

  await logAudit({
    action: "cms.update",
    status: "OK",
    actor_id: actorId,
    ip_hash: ipHash,
    metadata: {
      resource,
      fields: changedFields,
    },
  });

  return { item: data };
}

export async function deleteCmsResource(
  resource: CmsResource,
  idParam: string | null,
  actorId: string,
  ipHash: string,
) {
  if (resource === "app-config") {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "Konfigurasi app-config tidak dapat dihapus.",
    );
  }

  const parsedId = uuidSchema.safeParse(idParam ?? "");
  if (!parsedId.success) {
    throw validationErrorFromZod(parsedId.error);
  }

  const supabase = (await createClient()) as unknown as SupabaseClient;
  const table = RESOURCE_TABLE[resource];
  const { data, error } = await supabase
    .from(table)
    .delete()
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();

  if (error) {
    throw new Error("CMS_DELETE_FAILED");
  }

  if (!data) {
    throw new ApiError(404, "NOT_FOUND", "Data CMS tidak ditemukan.");
  }

  await logAudit({
    action: "cms.delete",
    status: "OK",
    actor_id: actorId,
    ip_hash: ipHash,
    metadata: {
      resource,
    },
  });

  return { deleted: true, id: parsedId.data };
}
