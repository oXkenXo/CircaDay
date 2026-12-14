"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_PUBLIC_CMS, type PublicCmsState } from "@/lib/cms/fallback";

const CMS_CLIENT_CACHE_MS = 60 * 60 * 1000; // 1 jam (FRONTEND.md 10.1)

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
                  ? data.recoveryProtocols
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
              engineConstants:
                data.engineConstants && Object.keys(data.engineConstants).length > 0
                  ? data.engineConstants
                  : DEFAULT_PUBLIC_CMS.engineConstants,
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
    },
  ),
);
