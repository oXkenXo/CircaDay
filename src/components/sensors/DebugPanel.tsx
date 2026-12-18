"use client";

import { useSyncExternalStore } from "react";
import { useStatusStore } from "@/lib/stores/statusStore";

const subscribeNoop = () => () => {};
const getClientDebug = () =>
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).get("debug") === "1";
const getServerDebug = () => false;

/**
 * Panel debug kalibrasi (FR-19 & FRONTEND.md 12).
 * Hanya tampil jika query ?debug=1 ada di URL.
 */
export function DebugPanel() {
  const enabled = useSyncExternalStore(
    subscribeNoop,
    getClientDebug,
    getServerDebug,
  );
  const debug = useStatusStore((s) => s.debug);

  if (!enabled) return null;

  return (
    <aside
      aria-label="Panel debug kalibrasi"
      className="fixed bottom-[calc(16px+var(--bottom-nav-offset,0px)+env(safe-area-inset-bottom))] md:bottom-4 right-4 z-50 rounded-[4px] bg-surface border border-border shadow-float p-3 text-[14px] text-ink mono-slashed max-w-[260px]"
    >
      <p className="font-medium mb-1.5 text-ink">Debug kalibrasi</p>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-ink-2">
        <dt>simulate()</dt>
        <dd className="text-right text-ink">{debug.lastSimulateMs.toFixed(2)} ms</dd>
        <dt>dBFS</dt>
        <dd className="text-right text-ink">
          {debug.lastDbfs !== null ? `${debug.lastDbfs.toFixed(1)}` : "—"}
        </dd>
        <dt>yaw / pitch</dt>
        <dd className="text-right text-ink">
          {debug.lastYawDeg !== null && debug.lastPitchDeg !== null
            ? `${Math.round(debug.lastYawDeg)}° / ${Math.round(debug.lastPitchDeg)}°`
            : "—"}
        </dd>
        <dt>eyeBlink</dt>
        <dd className="text-right text-ink">
          {debug.lastBlinkAvg !== null ? debug.lastBlinkAvg.toFixed(2) : "—"}
        </dd>
        <dt>eyeLookUp</dt>
        <dd className="text-right text-ink">
          {debug.lastEyeLookUpAvg !== null
            ? debug.lastEyeLookUpAvg.toFixed(2)
            : "—"}
        </dd>
        <dt>fps</dt>
        <dd className="text-right text-ink">
          {debug.fps !== null ? `${debug.fps}` : "—"}
        </dd>
      </dl>
    </aside>
  );
}
