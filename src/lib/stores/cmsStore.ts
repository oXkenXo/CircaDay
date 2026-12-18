"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  type CmsRecoveryProtocol,
  DEFAULT_PUBLIC_CMS,
  DEFAULT_RECOVERY_PROTOCOLS,
  type PublicCmsState,
} from "@/lib/cms/fallback";
import { DEFAULT_CONSTANTS, type EngineConstants } from "@/lib/engine/engine";

const CMS_CLIENT_CACHE_MS = 60 * 60 * 1000; // 1 jam (FRONTEND.md 10.1)

/** Nilai lama seed (12/10/12/10 & 5/4/5/6) yang diselaraskan ke 2–3% realistis (P1-3) bila DB belum dimigrasi. */
const LEGACY_BOOST_BY_TITLE: Record<string, { legacy: number[]; next: number }> = {
  "peregangan leher": { legacy: [12, 5], next: 2 },
  "senam mata 20-20-20": { legacy: [10, 4], next: 2 },
  "napas kotak 4-4-4-4": { legacy: [12, 5], next: 3 },
  "regangkan badan": { legacy: [10, 6], next: 3 },
};

/**
 * Menyelaraskan baris seed lama dari cache/DB pra-migrasi ke spesifikasi terbaru
 * (rec-4 camera_pose + energy_boost realistis 5/4/5/6) tanpa merusak UUID/is_active
 * atau menimpa nilai kustom admin selain nilai bawaan lama.
 */
function normalizeRecoveryProtocols(
  protocols: CmsRecoveryProtocol[],
): CmsRecoveryProtocol[] {
  const rec4Fallback = DEFAULT_RECOVERY_PROTOCOLS.find((p) => p.id === "rec-4");
  return protocols.map((p) => {
    const lowerTitle = p.title.trim().toLowerCase();
    const isLegacyRec4 =
      p.sensor_type === "timer" &&
      (p.id === "rec-4" ||
        lowerTitle.includes("jeda berdiri dan regangkan badan"));
    if (isLegacyRec4 && rec4Fallback) {
      return {
        ...p,
        title: rec4Fallback.title,
        sensor_type: rec4Fallback.sensor_type,
        duration_sec: rec4Fallback.duration_sec,
        energy_boost: rec4Fallback.energy_boost,
        steps: rec4Fallback.steps,
      };
    }
    const legacyBoost = LEGACY_BOOST_BY_TITLE[lowerTitle];
    if (legacyBoost && legacyBoost.legacy.includes(p.energy_boost)) {
      return { ...p, energy_boost: legacyBoost.next };
    }
    return p;
  });
}

function normalizeEngineConstants(
  constants: Partial<EngineConstants> | undefined,
): Partial<EngineConstants> {
  if (!constants || Object.keys(constants).length === 0) {
    return DEFAULT_PUBLIC_CMS.engineConstants;
  }
  if (constants.R_harian_max === 40) {
    return { ...constants, R_harian_max: DEFAULT_CONSTANTS.R_harian_max };
  }
  return constants;
}

interface CmsStoreState {
  cms: PublicCmsState;
  fetchedAt: number | null;
  loading: boolean;
  fetchPublicCms: (force?: boolean) => Promise<void>;
}

export const useCmsStore = create<CmsStoreState>()(
  persist(
    (set, get) => ({
      cms: DEFAULT_PUBLIC_CMS,
      fetchedAt: null,
      loading: false,

      fetchPublicCms: async (force = false) => {
        const { fetchedAt, loading } = get();
        if (loading) return;
        if (!force && fetchedAt && Date.now() - fetchedAt < CMS_CLIENT_CACHE_MS) {
          return;
        }

        set({ loading: true });
        try {
          const res = await fetch("/api/cms/public");
          if (!res.ok) {
            set({ loading: false });
            return;
          }
          const data = (await res.json()) as Partial<PublicCmsState>;
          set({
            cms: {
              recoveryProtocols:
                data.recoveryProtocols && data.recoveryProtocols.length > 0
                  ? normalizeRecoveryProtocols(data.recoveryProtocols)
                  : DEFAULT_PUBLIC_CMS.recoveryProtocols,
              caffeinePresets:
                data.caffeinePresets && data.caffeinePresets.length > 0
                  ? data.caffeinePresets
                  : DEFAULT_PUBLIC_CMS.caffeinePresets,
              scenarios:
                data.scenarios && data.scenarios.length > 0
                  ? data.scenarios
                  : DEFAULT_PUBLIC_CMS.scenarios,
              energyTips:
                data.energyTips && data.energyTips.length > 0
                  ? data.energyTips
                  : DEFAULT_PUBLIC_CMS.energyTips,
              engineConstants: normalizeEngineConstants(data.engineConstants),
              updatedAt: data.updatedAt ?? DEFAULT_PUBLIC_CMS.updatedAt,
            },
            fetchedAt: Date.now(),
            loading: false,
          });
        } catch {
          // Diam-diam pakai cadangan lokal DEFAULT_PUBLIC_CMS (FR-23)
          set({ loading: false });
        }
      },
    }),
    {
      name: "circaday:v1:cms",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ cms: state.cms, fetchedAt: state.fetchedAt }),
      merge: (persisted, current) => {
        const p = persisted as Partial<CmsStoreState> | undefined;
        if (!p?.cms) return current;
        return {
          ...current,
          ...p,
          cms: {
            ...current.cms,
            ...p.cms,
            recoveryProtocols: normalizeRecoveryProtocols(
              p.cms.recoveryProtocols ?? current.cms.recoveryProtocols,
            ),
            engineConstants: normalizeEngineConstants(p.cms.engineConstants),
          },
        };
      },
    },
  ),
);
