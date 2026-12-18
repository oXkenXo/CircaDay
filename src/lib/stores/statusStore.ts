"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AiSource } from "@/lib/ai/client";

export type SyncStatus = "local" | "synced" | "syncing" | "pending" | "error";

export interface AuthUserInfo {
  id: string;
  email: string;
  fullName: string;
  role: "user" | "demo_admin" | "admin";
}

export interface ToastPayload {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export interface DebugTelemetry {
  lastSimulateMs: number;
  lastDbfs: number | null;
  lastYawDeg: number | null;
  lastPitchDeg: number | null;
  lastBlinkAvg: number | null;
  lastEyeLookUpAvg: number | null;
  fps: number | null;
}

interface StatusState {
  aiSource: AiSource;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  isDemoMode: boolean;
  user: AuthUserInfo | null;
  toast: ToastPayload | null;
  lastBreakNotifyAt: number;
  debug: DebugTelemetry;
  setAiSource: (source: AiSource) => void;
  setSyncStatus: (status: SyncStatus) => void;
  markSyncedNow: () => void;
  setDemoMode: (active: boolean) => void;
  setUser: (user: AuthUserInfo | null) => void;
  updateUserName: (fullName: string) => void;
  showToast: (
    message: string,
    action?: { label: string; onClick: () => void },
    secondaryAction?: { label: string; onClick: () => void },
  ) => void;
  markBreakNotified: (atMs?: number) => void;
  clearToast: () => void;
  setDebug: (patch: Partial<DebugTelemetry>) => void;
}

let toastSeq = 1;

export const useStatusStore = create<StatusState>()(
  persist(
    (set) => ({
      aiSource: "ai",
      syncStatus: "local",
      lastSyncedAt: null,
      isDemoMode: false,
      user: null,
      toast: null,
      lastBreakNotifyAt: 0,
      debug: {
        lastSimulateMs: 0,
        lastDbfs: null,
        lastYawDeg: null,
        lastPitchDeg: null,
        lastBlinkAvg: null,
        lastEyeLookUpAvg: null,
        fps: null,
      },
      setAiSource: (aiSource) => set({ aiSource }),
      setSyncStatus: (syncStatus) => set({ syncStatus }),
      markSyncedNow: () =>
        set({
          syncStatus: "synced",
          lastSyncedAt: new Date().toISOString(),
        }),
      setDemoMode: (isDemoMode) => set({ isDemoMode }),
      setUser: (user) =>
        set({
          user,
          syncStatus: user ? "synced" : "local",
        }),
      updateUserName: (fullName) =>
        set((state) => ({
          user: state.user ? { ...state.user, fullName } : null,
        })),
      showToast: (message, action, secondaryAction) =>
        set({
          toast: {
            id: toastSeq++,
            message,
            actionLabel: action?.label,
            onAction: action?.onClick,
            secondaryActionLabel: secondaryAction?.label,
            onSecondaryAction: secondaryAction?.onClick,
          },
        }),
      markBreakNotified: (atMs = Date.now()) => set({ lastBreakNotifyAt: atMs }),
      clearToast: () => set({ toast: null }),
      setDebug: (patch) =>
        set((state) => ({ debug: { ...state.debug, ...patch } })),
    }),
    {
      name: "circaday:v1:status",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        isDemoMode: state.isDemoMode,
        aiSource: state.aiSource,
        lastSyncedAt: state.lastSyncedAt,
      }),
    },
  ),
);
