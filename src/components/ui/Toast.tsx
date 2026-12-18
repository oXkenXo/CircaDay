"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { useStatusStore } from "@/lib/stores/statusStore";

const TOAST_DURATION_MS = 5000;
const TOAST_ACTION_DURATION_MS = 8000;

/**
 * Toast tunggal dengan jeda saat hover/fokus dan saat tab tersembunyi (FRONTEND.md 4 no. 9 & 9.3).
 */
export function ToastHost() {
  const toast = useStatusStore((s) => s.toast);
  const clearToast = useStatusStore((s) => s.clearToast);

  const remainingRef = useRef<number>(TOAST_DURATION_MS);
  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pausedRef = useRef<boolean>(false);

  useEffect(() => {
    if (!toast) return;

    remainingRef.current = toast.actionLabel
      ? TOAST_ACTION_DURATION_MS
      : TOAST_DURATION_MS;
    pausedRef.current = false;

    const clearTimer = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const startTimer = () => {
      clearTimer();
      if (pausedRef.current || document.visibilityState === "hidden") return;
      startTimeRef.current = Date.now();
      timerRef.current = setTimeout(() => {
        clearToast();
      }, remainingRef.current);
    };

    const pauseTimer = () => {
      if (timerRef.current) {
        remainingRef.current = Math.max(
          0,
          remainingRef.current - (Date.now() - startTimeRef.current),
        );
        clearTimer();
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        pauseTimer();
      } else if (!pausedRef.current) {
        startTimer();
      }
    };

    startTimer();
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearTimer();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [toast, clearToast]);

  const handlePause = () => {
    pausedRef.current = true;
    if (timerRef.current) {
      remainingRef.current = Math.max(
        0,
        remainingRef.current - (Date.now() - startTimeRef.current),
      );
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleResume = () => {
    pausedRef.current = false;
    if (toast && document.visibilityState !== "hidden") {
      startTimeRef.current = Date.now();
      timerRef.current = setTimeout(() => {
        clearToast();
      }, Math.max(500, remainingRef.current));
    }
  };

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed z-50 inset-x-4 bottom-[calc(16px+var(--bottom-nav-offset,0px)+var(--workmode-offset,0px)+env(safe-area-inset-bottom))] md:inset-x-auto md:left-6 md:bottom-[calc(24px+var(--workmode-offset,0px))] pointer-events-none flex justify-center md:justify-start"
    >
      <AnimatePresence mode="popLayout">
        {toast ? (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            onPointerEnter={handlePause}
            onPointerLeave={handleResume}
            onFocus={handlePause}
            onBlur={handleResume}
            className="pointer-events-auto flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-4 gap-y-2 bg-ink text-on-ink rounded-[4px] px-4 py-3 shadow-float w-full sm:w-auto sm:max-w-[520px]"
          >
            <p className="text-[15px] leading-[1.4]">{toast.message}</p>
            {toast.actionLabel && toast.onAction ? (
              <div className="flex items-center gap-3.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const currentId = toast.id;
                    toast.onAction?.();
                    if (useStatusStore.getState().toast?.id === currentId) {
                      clearToast();
                    }
                  }}
                  className="btn-press inline-flex items-center min-h-9 text-[15px] font-medium underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  {toast.actionLabel}
                </button>
                {toast.secondaryActionLabel && toast.onSecondaryAction ? (
                  <button
                    type="button"
                    onClick={() => {
                      const currentId = toast.id;
                      toast.onSecondaryAction?.();
                      if (useStatusStore.getState().toast?.id === currentId) {
                        clearToast();
                      }
                    }}
                    className="btn-press inline-flex items-center min-h-9 text-[15px] font-medium opacity-85 hover:opacity-100 underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    {toast.secondaryActionLabel}
                  </button>
                ) : null}
              </div>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
