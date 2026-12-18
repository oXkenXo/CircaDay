"use client";

import { Bed, Coffee, GripVertical, Moon, PhoneOff } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { HourRow, Load } from "@/lib/engine/engine";
import { formatHour, formatMg } from "@/lib/format";
import { EASE_OUT, SPRING_BOUNCY, SPRING_SNAP } from "@/lib/motion";

export interface TimelineTaskMarker {
  hour: number | null;
  load: Load;
  title?: string;
}

export interface BatteryTimelineProps {
  rows: HourRow[];
  wakeHour: number;
  bedTime: number;
  caffeineCutoff: number;
  caffeineAtBed: number;
  screenOffTime: number;
  /** undefined / null = tidak ada kopi (TIDAK dirender sebagai penanda); angka = jam dinding kopi terakhir */
  lastCaffeineTime?: number | null;
  napTime?: number | null;
  napMinutes?: number;
  tasks?: TimelineTaskMarker[];
  /** Apakah garis waktu duduk di atas panggung gelap (default true pada v2) */
  onStage?: boolean;
  heroOnlyCoffee?: boolean;
  whatIfActive?: boolean;
  interactiveCoffee?: boolean;
  interactiveScreenOff?: boolean;
  interactiveNap?: boolean;
  showDragHint?: boolean;
  /** Sembunyikan jalur penanda pil (untuk tampilan read-only ringkas seperti scrollytelling) */
  hideMarkers?: boolean;
  onCoffeeChange?: (time: number | null) => void;
  onScreenOffChange?: (time: number) => void;
  onNapChange?: (next: { time?: number; minutes: number }) => void;
  onDragStateChange?: (dragging: boolean) => void;
}

type MarkerId = "coffee" | "nap" | "screenOff" | "bed" | "screenBed";

function clockToRel(clock: number, wakeHour: number): number {
  return (((clock - wakeHour) % 24) + 24) % 24;
}

function relToClock(rel: number, wakeHour: number): number {
  const norm = (((wakeHour + rel) % 24) + 24) % 24;
  return Math.round(norm * 4) / 4;
}

function relToPercent(rel: number): number {
  const raw = ((rel + 0.5) / 24) * 100;
  return Math.max(2, Math.min(98, raw));
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Skala jam bertingkat + Penanda pil 36px bisa diseret (A2, DESIGN 7, 9.2, 10):
 * - Pil & garis vertikal memakai clamp X terpusat yang IDENTIK (tidak pernah lepas di ujung kiri/kanan).
 * - Penanda di jam sama (mis. HP off & tidur 00.00) otomatis tergabung jadi satu pil ganda.
 * - "Tanpa kopi" (null) TIDAK dirender sebagai penanda di garis waktu.
 * - Jalur anti-tumpuk: maks 2 jalur mobile (<640px), maks 3 jalur desktop; tidak menutupi label jam.
 * - Seret mulus <16ms, snap 15 mnt + tick menyala 120ms, lepas → pegas SPRING_BOUNCY (M7).
 */
export function BatteryTimeline({
  rows,
  wakeHour,
  bedTime,
  caffeineCutoff,
  caffeineAtBed,
  screenOffTime,
  lastCaffeineTime,
  napTime = 13,
  napMinutes = 0,
  tasks = [],
  onStage = true,
  heroOnlyCoffee = false,
  whatIfActive = false,
  interactiveCoffee = false,
  interactiveScreenOff = false,
  interactiveNap = false,
  showDragHint = false,
  hideMarkers = false,
  onCoffeeChange,
  onScreenOffChange,
  onNapChange,
  onDragStateChange,
}: BatteryTimelineProps) {
  const reduced = useReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [trackWidth, setTrackWidth] = useState(720);
  const [activeDrag, setActiveDrag] = useState<
    "coffee" | "screenOff" | "nap-move" | "nap-resize" | null
  >(null);
  const [openTip, setOpenTip] = useState<MarkerId | null>(null);
  const [openTaskTip, setOpenTaskTip] = useState<string | null>(null);
  const [snapTickIdx, setSnapTickIdx] = useState<number | null>(null);
  const snapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSnapValRef = useRef<string>("");
  const dragStartXRef = useRef(0);
  const dragStartMinutesRef = useRef(0);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const updateWidth = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setTrackWidth(w);
    };
    updateWidth();
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 0) setTrackWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
    };
  }, []);

  const flashSnapTick = useCallback(
    (relHours: number, key: string) => {
      if (reduced || lastSnapValRef.current === key) return;
      lastSnapValRef.current = key;
      const idx = clamp(Math.round(relHours), 0, 23);
      setSnapTickIdx(idx);
      if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
      snapTimerRef.current = setTimeout(() => {
        setSnapTickIdx(null);
      }, 120);
    },
    [reduced],
  );

  // Batas jam relatif untuk seret
  const coffeeMinRel = clockToRel(8, wakeHour);
  const coffeeMaxRel = clockToRel(20, wakeHour);
  const bedRel = clockToRel(bedTime, wakeHour) || 17;
  const screenMinRel = Math.max(1, bedRel - 5);
  const screenMaxRel = bedRel;
  const napMinRel = clockToRel(11, wakeHour);
  const napMaxRel = clockToRel(16, wakeHour);

  const clientXToRel = useCallback((clientX: number): number => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    const frac = (clientX - rect.left) / rect.width;
    return frac * 24 - 0.5;
  }, []);

  const updateCoffeeFromClientX = useCallback(
    (clientX: number) => {
      if (!onCoffeeChange) return;
      const rel = clientXToRel(clientX);
      if (rel < coffeeMinRel - 0.6) {
        flashSnapTick(Math.max(0, coffeeMinRel - 1), "coffee-none");
        onCoffeeChange(null);
        return;
      }
      const clampedRel = clamp(rel, coffeeMinRel, coffeeMaxRel);
      const snappedRel = Math.round(clampedRel * 4) / 4;
      const clock = relToClock(snappedRel, wakeHour);
      flashSnapTick(snappedRel, `coffee-${clock}`);
      onCoffeeChange(clock);
    },
    [
      clientXToRel,
      coffeeMaxRel,
      coffeeMinRel,
      flashSnapTick,
      onCoffeeChange,
      wakeHour,
    ],
  );

  const updateScreenOffFromClientX = useCallback(
    (clientX: number) => {
      if (!onScreenOffChange) return;
      const rel = clientXToRel(clientX);
      const clampedRel = clamp(rel, screenMinRel, screenMaxRel);
      const snappedRel = Math.round(clampedRel * 4) / 4;
      const clock = relToClock(snappedRel, wakeHour);
      flashSnapTick(snappedRel, `screen-${clock}`);
      onScreenOffChange(clock);
    },
    [
      clientXToRel,
      flashSnapTick,
      onScreenOffChange,
      screenMaxRel,
      screenMinRel,
      wakeHour,
    ],
  );

  const updateNapMoveFromClientX = useCallback(
    (clientX: number) => {
      if (!onNapChange) return;
      const rel = clientXToRel(clientX);
      const clampedRel = clamp(rel, napMinRel, napMaxRel);
      const snappedRel = Math.round(clampedRel * 4) / 4;
      const clock = relToClock(snappedRel, wakeHour);
      flashSnapTick(snappedRel, `nap-${clock}`);
      onNapChange({
        time: clock,
        minutes: napMinutes > 0 ? napMinutes : 20,
      });
    },
    [
      clientXToRel,
      flashSnapTick,
      napMaxRel,
      napMinRel,
      napMinutes,
      onNapChange,
      wakeHour,
    ],
  );

  const updateNapResizeFromClientX = useCallback(
    (clientX: number) => {
      if (!onNapChange) return;
      const deltaPx = clientX - dragStartXRef.current;
      const deltaSteps = Math.round(deltaPx / 16);
      const nextMinutes = clamp(
        dragStartMinutesRef.current + deltaSteps * 5,
        0,
        30,
      );
      flashSnapTick(clockToRel(napTime ?? 13, wakeHour), `nap-dur-${nextMinutes}`);
      onNapChange({ time: napTime ?? 13, minutes: nextMinutes });
    },
    [flashSnapTick, napTime, onNapChange, wakeHour],
  );

  const startDrag = (
    kind: "coffee" | "screenOff" | "nap-move" | "nap-resize",
    e: React.PointerEvent<HTMLElement>,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setOpenTip(null);
    setActiveDrag(kind);
    onDragStateChange?.(true);
    dragStartXRef.current = e.clientX;
    dragStartMinutesRef.current = napMinutes;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Abaikan pada environment uji tanpa pointer capture
    }
    if (kind === "coffee") updateCoffeeFromClientX(e.clientX);
    if (kind === "screenOff") updateScreenOffFromClientX(e.clientX);
  };

  const moveDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (!activeDrag) return;
    e.preventDefault();
    if (activeDrag === "coffee") updateCoffeeFromClientX(e.clientX);
    else if (activeDrag === "screenOff") updateScreenOffFromClientX(e.clientX);
    else if (activeDrag === "nap-move") updateNapMoveFromClientX(e.clientX);
    else if (activeDrag === "nap-resize") updateNapResizeFromClientX(e.clientX);
  };

  const endDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (!activeDrag) return;
    setActiveDrag(null);
    onDragStateChange?.(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Abaikan
    }
  };

  // Keyboard (DESIGN 10: ←/→ = 15 mnt, Shift+←/→ & PageUp/PageDown = 60 mnt, Home = Tanpa kopi)
  const handleCoffeeKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!interactiveCoffee || !onCoffeeChange) return;
    const curRel =
      lastCaffeineTime === null || lastCaffeineTime === undefined
        ? coffeeMinRel - 0.25
        : clockToRel(lastCaffeineTime, wakeHour);

    if (e.key === "Home") {
      e.preventDefault();
      flashSnapTick(Math.max(0, coffeeMinRel - 1), "coffee-none");
      onCoffeeChange(null);
      return;
    }
    if (e.key === "End") {
      e.preventDefault();
      const clock = relToClock(coffeeMaxRel, wakeHour);
      flashSnapTick(coffeeMaxRel, `coffee-${clock}`);
      onCoffeeChange(clock);
      return;
    }

    const step = e.shiftKey ? 1 : 0.25;
    let delta = 0;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") delta = -step;
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") delta = step;
    else if (e.key === "PageDown") delta = -1;
    else if (e.key === "PageUp") delta = 1;
    else return;

    e.preventDefault();
    const nextRel = curRel + delta;
    if (nextRel < coffeeMinRel) {
      flashSnapTick(Math.max(0, coffeeMinRel - 1), "coffee-none");
      onCoffeeChange(null);
    } else {
      const clamped = clamp(nextRel, coffeeMinRel, coffeeMaxRel);
      const snapped = Math.round(clamped * 4) / 4;
      const clock = relToClock(snapped, wakeHour);
      flashSnapTick(snapped, `coffee-${clock}`);
      onCoffeeChange(clock);
    }
  };

  const handleScreenOffKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!interactiveScreenOff || !onScreenOffChange) return;
    const curRel = clockToRel(screenOffTime, wakeHour);
    const step = e.shiftKey ? 1 : 0.25;

    let nextRel: number | null = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") nextRel = curRel - step;
    else if (e.key === "ArrowRight" || e.key === "ArrowUp")
      nextRel = curRel + step;
    else if (e.key === "PageDown") nextRel = curRel - 1;
    else if (e.key === "PageUp") nextRel = curRel + 1;
    else if (e.key === "Home") nextRel = screenMinRel;
    else if (e.key === "End") nextRel = screenMaxRel;

    if (nextRel !== null) {
      e.preventDefault();
      const clamped = clamp(nextRel, screenMinRel, screenMaxRel);
      const snapped = Math.round(clamped * 4) / 4;
      const clock = relToClock(snapped, wakeHour);
      flashSnapTick(snapped, `screen-${clock}`);
      onScreenOffChange(clock);
    }
  };

  const handleNapKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!interactiveNap || !onNapChange) return;
    const step = e.shiftKey ? 10 : 5;
    let nextMin: number | null = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown")
      nextMin = clamp(napMinutes - step, 0, 30);
    else if (e.key === "ArrowRight" || e.key === "ArrowUp")
      nextMin = clamp(napMinutes + step, 0, 30);
    else if (e.key === "PageDown") nextMin = clamp(napMinutes - 10, 0, 30);
    else if (e.key === "PageUp") nextMin = clamp(napMinutes + 10, 0, 30);
    else if (e.key === "Home") nextMin = 0;
    else if (e.key === "End") nextMin = 30;

    if (nextMin !== null) {
      e.preventDefault();
      flashSnapTick(clockToRel(napTime ?? 13, wakeHour), `nap-dur-${nextMin}`);
      onNapChange({ time: napTime ?? 13, minutes: nextMin });
    }
  };

  // A2: "Tanpa kopi" (null / undefined) BUKAN penanda di garis waktu
  const coffeeVisible =
    lastCaffeineTime !== undefined && lastCaffeineTime !== null;
  const coffeeRel = coffeeVisible ? clockToRel(lastCaffeineTime, wakeHour) : 0;
  const screenRel = clockToRel(screenOffTime, wakeHour);
  const napRel = clockToRel(napTime ?? 13, wakeHour);

  // A2: Gabung HP off + Tidur jika di jam sama (<= 20 menit) agar tidak bertumpuk
  const mergeScreenAndBed =
    !heroOnlyCoffee && Math.abs(screenRel - bedRel) <= 0.35;

  const coffeePct = relToPercent(coffeeRel);
  const screenPct = relToPercent(screenRel);
  const napPct = relToPercent(napRel);
  const bedPct = relToPercent(bedRel);

  // Packing jalur anti-tumpuk: cek kecocokan lebar nyata di setiap baris sebelum menempatkan,
  // sehingga pil TIDAK PERNAH saling bertumpuk bahkan saat mepet tepi kanan di 360px/375px.
  const markerLayout = useMemo(() => {
    const compact = trackWidth < 460;
    const maxTracks = 3;
    const items: { id: MarkerId; pct: number; halfW: number }[] = [];

    if (coffeeVisible) {
      items.push({
        id: "coffee",
        pct: coffeePct,
        halfW: compact
          ? interactiveCoffee && whatIfActive
            ? 52
            : 44
          : interactiveCoffee && whatIfActive
            ? 56
            : 48,
      });
    }
    if (!heroOnlyCoffee) {
      if (interactiveNap) {
        items.push({
          id: "nap",
          pct: napPct,
          halfW: compact
            ? napMinutes > 0
              ? 64
              : 78
            : napMinutes > 0
              ? 84
              : 84,
        });
      }
      if (mergeScreenAndBed) {
        items.push({
          id: "screenBed",
          pct: bedPct,
          halfW: compact
            ? interactiveScreenOff && whatIfActive
              ? 88
              : 80
            : interactiveScreenOff && whatIfActive
              ? 106
              : 98,
        });
      } else {
        items.push({
          id: "screenOff",
          pct: screenPct,
          halfW: compact
            ? interactiveScreenOff && whatIfActive
              ? 52
              : 44
            : interactiveScreenOff && whatIfActive
              ? 56
              : 48,
        });
        items.push({ id: "bed", pct: bedPct, halfW: compact ? 52 : 56 });
      }
    }

    items.sort((a, b) => a.pct - b.pct);
    const rowsMap: Record<MarkerId, 0 | 1 | 2> = {
      coffee: 0,
      nap: 0,
      screenOff: 0,
      bed: 0,
      screenBed: 0,
    };
    const pillPctMap: Record<MarkerId, number> = {
      coffee: coffeePct,
      nap: napPct,
      screenOff: screenPct,
      bed: bedPct,
      screenBed: bedPct,
    };

    const rowRight: number[] = Array(maxTracks).fill(-Infinity);
    let highestRow = 0;
    const safeW = Math.max(240, trackWidth);
    const gap = 8;
    const edgePad = 2;

    for (const item of items) {
      const naturalX = (item.pct / 100) * safeW;
      const minBound = item.halfW + edgePad;
      const maxBound = Math.max(minBound, safeW - item.halfW - edgePad);
      const clampedX = clamp(naturalX, minBound, maxBound);

      let chosen = -1;
      let chosenX = clampedX;
      for (let r = 0; r < maxTracks; r++) {
        const minCenter = Math.max(minBound, rowRight[r] + gap + item.halfW);
        if (minCenter <= maxBound) {
          chosen = r;
          chosenX = clamp(Math.max(clampedX, minCenter), minBound, maxBound);
          break;
        }
      }
      if (chosen < 0) {
        chosen = 0;
        for (let r = 1; r < maxTracks; r++) {
          if (rowRight[r] < rowRight[chosen]) chosen = r;
        }
        chosenX = clampedX;
      }

      rowsMap[item.id] = chosen as 0 | 1 | 2;
      pillPctMap[item.id] = Number(((chosenX / safeW) * 100).toFixed(2));
      rowRight[chosen] = chosenX + item.halfW;
      if (chosen > highestRow) highestRow = chosen;
    }

    const rowCount = items.length === 0 ? 0 : highestRow + 1;
    return { rowsMap, pillPctMap, rowCount };
  }, [
    bedPct,
    coffeePct,
    coffeeVisible,
    heroOnlyCoffee,
    interactiveCoffee,
    interactiveNap,
    interactiveScreenOff,
    mergeScreenAndBed,
    napMinutes,
    napPct,
    screenPct,
    trackWidth,
    whatIfActive,
  ]);

  const taskByCell = useMemo(() => {
    const map = new Map<number, { heavyCritical: boolean; titles: string[] }>();
    for (const t of tasks) {
      if (t.hour === null) continue;
      const target = Math.floor(((t.hour % 24) + 24) % 24);
      const idx = rows.findIndex((r) => Math.floor(r.clock) === target);
      if (idx < 0) continue;
      const row = rows[idx];
      const isHeavyCrit =
        t.load === "heavy" && row.phase === "awake" && row.zone === "Kritis";
      const prev = map.get(idx);
      map.set(idx, {
        heavyCritical: Boolean(prev?.heavyCritical || isHeavyCrit),
        titles: [...(prev?.titles ?? []), t.title || "Tugas"],
      });
    }
    return map;
  }, [rows, tasks]);

  const hasTaskMarkers = taskByCell.size > 0;
  const labelStep = heroOnlyCoffee || trackWidth < 540 ? 6 : 3;

  const tickMajorCls = onStage ? "bg-on-stage-2" : "bg-ink-2";
  const tickMinorCls = onStage ? "bg-stage-line" : "bg-border";
  const labelTextCls = onStage ? "text-on-stage-2" : "text-ink-2";
  const connectorRestCls = onStage ? "border-on-stage-2/70" : "border-ink-2";
  const connectorDragCls = onStage ? "border-on-stage" : "border-ink";
  const pillSurfaceCls = onStage
    ? "bg-stage-well text-on-stage border-stage-line hover:border-on-stage-2"
    : "bg-surface text-ink border-border hover:border-ink-2";
  const pillGripCls = onStage ? "text-on-stage-2" : "text-ink-2";

  const tipMessage = useMemo(() => {
    if (openTaskTip) return openTaskTip;
    if (!openTip) return null;
    if (openTip === "coffee") {
      if (lastCaffeineTime === null || lastCaffeineTime === undefined) {
        return `Batas kopi hari ini ${formatHour(caffeineCutoff)}. Belum ada kopi tercatat.`;
      }
      return `Batas kopi hari ini ${formatHour(caffeineCutoff)}. Kopimu jam ${formatHour(lastCaffeineTime)} masih tersisa ${formatMg(caffeineAtBed)} saat tidur.`;
    }
    if (openTip === "screenBed") {
      return `HP off dan target tidur sama-sama jam ${formatHour(bedTime)}. Melepas layar satu jam lebih awal menjaga kesiapan tidur.`;
    }
    if (openTip === "screenOff") {
      return `HP off jam ${formatHour(screenOffTime)}. Melepas layar setidaknya satu jam sebelum tidur menjaga kesiapan tidur.`;
    }
    if (openTip === "bed") {
      return `Target waktu tidur jam ${formatHour(bedTime)}.`;
    }
    return `Tidur siang ${napMinutes} menit sekitar jam ${formatHour(napTime ?? 13)}.`;
  }, [
    bedTime,
    caffeineAtBed,
    caffeineCutoff,
    lastCaffeineTime,
    napMinutes,
    napTime,
    openTaskTip,
    openTip,
    screenOffTime,
  ]);

  const trackHeightCls =
    markerLayout.rowCount === 0
      ? "h-1"
      : markerLayout.rowCount === 3
        ? "h-[144px]"
        : markerLayout.rowCount === 2
          ? "h-[98px]"
          : "h-[50px]";

  const compactScreenBed = trackWidth < 400;
  const rowZCls = (row: 0 | 1 | 2, isDraggingThis: boolean) =>
    isDraggingThis ? "z-30" : row === 0 ? "z-20" : row === 1 ? "z-10" : "z-[5]";

  return (
    <div className="flex flex-col gap-1.5 select-none min-w-0 w-full">
      {/* ⑦ Skala jam bertingkat: mayor 8px tiap 3j, minor 4px tiap 1j + kilat M7 snap */}
      <div className="pr-2 sm:pr-2.5 min-w-0">
        <div ref={trackRef} className="grid grid-cols-24 items-start h-3">
          {rows.map((row, i) => {
            const isMajor = i % 3 === 0;
            const isSnapped = snapTickIdx === i;
            return (
              <div
                key={row.h}
                className="relative flex flex-col items-center justify-start h-full min-w-0"
              >
                <span
                  aria-hidden="true"
                  className={`transition-colors duration-[var(--dur-fast)] ${
                    isSnapped
                      ? "h-3 w-[2px] bg-on-stage"
                      : isMajor
                        ? `h-2 w-px ${tickMajorCls}`
                        : `h-1 w-px ${tickMinorCls}`
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Penanda tugas persegi 5px di baris tersendiri (terpisah dari tick jam agar tidak membentuk ⊥) */}
        {hasTaskMarkers ? (
          <div className="grid grid-cols-24 items-center h-3 mt-0.5">
            {rows.map((row, i) => {
              const cellTask = taskByCell.get(i);
              if (!cellTask) {
                return <div key={row.h} className="h-full min-w-0" />;
              }
              const taskLabel = `Tugas jam ${formatHour(row.clock)}: ${cellTask.titles.join(", ")}.${
                cellTask.heavyCritical ? " Jam ini energimu sedang habis." : ""
              }`;
              return (
                <div
                  key={row.h}
                  className="flex items-center justify-center h-full min-w-0"
                >
                  <button
                    type="button"
                    aria-label={taskLabel}
                    title={taskLabel}
                    onClick={() => {
                      setOpenTip(null);
                      setOpenTaskTip((prev) =>
                        prev === taskLabel ? null : taskLabel,
                      );
                    }}
                    className={`hit w-[6px] h-[6px] rounded-[1px] cursor-pointer transition-transform hover:scale-125 ${
                      cellTask.heavyCritical
                        ? "bg-accent"
                        : onStage
                          ? "bg-on-stage-2"
                          : "bg-ink"
                    }`}
                  />
                </div>
              );
            })}
          </div>
        ) : null}

        {/* Label jam tabular 14px (utuh tanpa terpotong) */}
        <div
          className={`relative h-5 mt-0.5 text-[14px] leading-[1.3] tabular ${labelTextCls}`}
        >
          {rows.map((row, i) => {
            if (i % labelStep !== 0) return null;
            const pct = relToPercent(i);
            const alignCls =
              i === 0
                ? "translate-x-0"
                : i >= 21
                  ? "-translate-x-full"
                  : "-translate-x-1/2";
            return (
              <span
                key={row.h}
                style={{ left: `${pct}%` }}
                className={`absolute top-0 whitespace-nowrap ${alignCls}`}
              >
                {formatHour(row.clock)}
              </span>
            );
          })}
        </div>

        {/* ⑨ Jalur penanda pil 36px — clamp identik antara pil & garis vertikal, maks 2 baris mobile / 3 desktop */}
        {!hideMarkers ? (
          <div
            className={`relative mt-1.5 overflow-visible transition-[height] duration-200 ease-out ${trackHeightCls}`}
          >
          {/* Penanda KOPI (hanya muncul bila ada kopi; "Tanpa kopi" bukan penanda) */}
          <AnimatePresence initial={false}>
            {coffeeVisible ? (
              <motion.div
                key="coffee-marker"
                initial={reduced ? false : { opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, scale: 0.9 }}
                transition={reduced ? { duration: 0.01 } : SPRING_SNAP}
                style={{
                  left: `${markerLayout.pillPctMap.coffee}%`,
                  top: 10 + markerLayout.rowsMap.coffee * 44,
                }}
                className={`absolute w-0 h-0 transition-[top] duration-200 ease-out ${rowZCls(
                  markerLayout.rowsMap.coffee,
                  activeDrag === "coffee",
                )}`}
              >
                <span
                  aria-hidden="true"
                  style={{
                    height: 12 + markerLayout.rowsMap.coffee * 44,
                    top: -(12 + markerLayout.rowsMap.coffee * 44),
                  }}
                  className={`pointer-events-none absolute left-0 -translate-x-1/2 border-l-[1.5px] ${
                    activeDrag === "coffee"
                      ? `border-solid ${connectorDragCls}`
                      : `border-dashed ${connectorRestCls}`
                  }`}
                />

                <motion.button
                  type="button"
                  role={interactiveCoffee ? "slider" : undefined}
                  aria-label="Jam kopi terakhir"
                  aria-valuemin={interactiveCoffee ? 7.75 : undefined}
                  aria-valuemax={interactiveCoffee ? 20 : undefined}
                  aria-valuenow={
                    interactiveCoffee ? lastCaffeineTime : undefined
                  }
                  aria-valuetext={
                    interactiveCoffee ? formatHour(lastCaffeineTime) : undefined
                  }
                  title={
                    interactiveCoffee
                      ? "Geser untuk mengubah jam kopi terakhir"
                      : `Kopi terakhir jam ${formatHour(lastCaffeineTime)}`
                  }
                  animate={
                    reduced
                      ? undefined
                      : { scale: activeDrag === "coffee" ? 1.06 : 1 }
                  }
                  whileHover={
                    interactiveCoffee && !reduced && activeDrag !== "coffee"
                      ? { scale: 1.03 }
                      : undefined
                  }
                  transition={
                    activeDrag === "coffee" ? SPRING_SNAP : SPRING_BOUNCY
                  }
                  onPointerDown={
                    interactiveCoffee
                      ? (e) => startDrag("coffee", e)
                      : undefined
                  }
                  onPointerMove={interactiveCoffee ? moveDrag : undefined}
                  onPointerUp={interactiveCoffee ? endDrag : undefined}
                  onPointerCancel={interactiveCoffee ? endDrag : undefined}
                  onKeyDown={
                    interactiveCoffee
                      ? handleCoffeeKeyDown
                      : (e) => {
                          if (e.key === "Escape") setOpenTip(null);
                        }
                  }
                  onClick={() => {
                    if (!interactiveCoffee) {
                      setOpenTip((prev) =>
                        prev === "coffee" ? null : "coffee",
                      );
                    }
                  }}
                  style={interactiveCoffee ? { touchAction: "none" } : undefined}
                  className={`hit-abs absolute top-0 left-0 -translate-x-1/2 h-8 sm:h-9 px-2.5 sm:px-3 rounded-full border inline-flex items-center gap-1 sm:gap-1.5 text-[14px] font-medium tabular whitespace-nowrap transition-colors ${pillSurfaceCls} ${
                    interactiveCoffee
                      ? activeDrag === "coffee"
                        ? "cursor-grabbing shadow-float z-20"
                        : "cursor-grab z-10"
                      : "cursor-pointer z-10"
                  }`}
                >
                  {interactiveCoffee && whatIfActive ? (
                    <span
                      className={`inline-flex ${pillGripCls} -ml-1`}
                      aria-hidden="true"
                    >
                      <GripVertical
                        size={14}
                        strokeWidth={1.75}
                        absoluteStrokeWidth
                      />
                    </span>
                  ) : null}
                  <Coffee
                    size={16}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                    aria-hidden="true"
                  />
                  <span>{formatHour(lastCaffeineTime)}</span>
                </motion.button>

                {heroOnlyCoffee && showDragHint ? (
                  <span className="pointer-events-none absolute top-2 left-[52px] text-[14px] text-on-stage-2 whitespace-nowrap">
                    ← geser
                  </span>
                ) : null}
              </motion.div>
            ) : null}
          </AnimatePresence>

          {/* Penanda TIDUR SIANG (mode Coba ubah kebiasaan) */}
          <AnimatePresence>
            {!heroOnlyCoffee && interactiveNap ? (
              <motion.div
                key="nap-marker"
                initial={reduced ? false : { opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, scale: 0.92 }}
                transition={reduced ? { duration: 0.01 } : SPRING_SNAP}
                style={{
                  left: `${markerLayout.pillPctMap.nap}%`,
                  top: 10 + markerLayout.rowsMap.nap * 44,
                }}
                className={`absolute w-0 h-0 transition-[top] duration-200 ease-out ${rowZCls(
                  markerLayout.rowsMap.nap,
                  activeDrag === "nap-move" || activeDrag === "nap-resize",
                )}`}
              >
                <span
                  aria-hidden="true"
                  style={{
                    height: 12 + markerLayout.rowsMap.nap * 44,
                    top: -(12 + markerLayout.rowsMap.nap * 44),
                  }}
                  className={`pointer-events-none absolute left-0 -translate-x-1/2 border-l-[1.5px] ${
                    activeDrag === "nap-move" || activeDrag === "nap-resize"
                      ? `border-solid ${connectorDragCls}`
                      : `border-dashed ${connectorRestCls}`
                  }`}
                />

                <motion.div
                  animate={
                    reduced
                      ? undefined
                      : {
                          scale:
                            activeDrag === "nap-move" ||
                            activeDrag === "nap-resize"
                              ? 1.06
                              : 1,
                        }
                  }
                  transition={
                    activeDrag === "nap-move" || activeDrag === "nap-resize"
                      ? SPRING_SNAP
                      : SPRING_BOUNCY
                  }
                  className={`absolute top-0 left-0 -translate-x-1/2 inline-flex items-center h-8 sm:h-9 rounded-full border ${
                    onStage
                      ? "bg-stage-well text-on-stage"
                      : "bg-surface text-ink"
                  } ${
                    napMinutes > 0
                      ? onStage
                        ? "border-stage-line"
                        : "border-border"
                      : onStage
                        ? "border-dashed border-on-stage-2"
                        : "border-dashed border-ink-2"
                  } ${
                    activeDrag === "nap-move" || activeDrag === "nap-resize"
                      ? "shadow-float z-20"
                      : "z-10"
                  }`}
                >
                  <button
                    type="button"
                    role="slider"
                    aria-label="Durasi tidur siang"
                    aria-valuemin={0}
                    aria-valuemax={30}
                    aria-valuenow={napMinutes}
                    aria-valuetext={
                      napMinutes > 0
                        ? `${napMinutes} menit jam ${formatHour(napTime ?? 13)}`
                        : "Tanpa tidur siang"
                    }
                    title="Geser jam tidur siang atau ketuk untuk tambah 20 menit"
                    onPointerDown={(e) => startDrag("nap-move", e)}
                    onPointerMove={moveDrag}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    onKeyDown={handleNapKeyDown}
                    onClick={() => {
                      if (napMinutes === 0) {
                        onNapChange?.({ time: napTime ?? 13, minutes: 20 });
                      }
                    }}
                    style={{ touchAction: "none" }}
                    className="hit h-full pl-3 pr-2 inline-flex items-center gap-1.5 text-[14px] font-medium tabular whitespace-nowrap cursor-grab active:cursor-grabbing rounded-l-full"
                  >
                    <Bed
                      size={16}
                      strokeWidth={1.75}
                      absoluteStrokeWidth
                      aria-hidden="true"
                    />
                    <span>
                      {napMinutes > 0 ? (
                        <>
                          <span className="hidden sm:inline">Tidur siang </span>
                          <span className="sm:hidden">Tidur </span>
                          {napMinutes}m
                        </>
                      ) : (
                        "+ Tidur siang"
                      )}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label="Ubah durasi tidur siang"
                    title="Tarik kanan/kiri untuk ubah durasi tidur siang"
                    onPointerDown={(e) => startDrag("nap-resize", e)}
                    onPointerMove={moveDrag}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    onKeyDown={handleNapKeyDown}
                    style={{ touchAction: "none" }}
                    className="hit h-full px-1.5 inline-flex items-center justify-center border-l border-border cursor-ew-resize rounded-r-full text-ink-2 hover:text-ink"
                  >
                    <GripVertical
                      size={14}
                      strokeWidth={1.75}
                      absoluteStrokeWidth
                      aria-hidden="true"
                    />
                  </button>
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {/* Penanda GABUNGAN: HP off & Tidur di jam yang sama (A2 — nol tumpuk!) */}
          {!heroOnlyCoffee && mergeScreenAndBed ? (
            <div
              style={{
                left: `${markerLayout.pillPctMap.screenBed}%`,
                top: 10 + markerLayout.rowsMap.screenBed * 44,
              }}
              className={`absolute w-0 h-0 transition-[top] duration-200 ease-out ${rowZCls(
                markerLayout.rowsMap.screenBed,
                activeDrag === "screenOff",
              )}`}
            >
              <span
                aria-hidden="true"
                style={{
                  height: 12 + markerLayout.rowsMap.screenBed * 44,
                  top: -(12 + markerLayout.rowsMap.screenBed * 44),
                }}
                className={`pointer-events-none absolute left-0 -translate-x-1/2 border-l-[1.5px] ${
                  activeDrag === "screenOff"
                    ? `border-solid ${connectorDragCls}`
                    : `border-dashed ${connectorRestCls}`
                }`}
              />

              <motion.button
                type="button"
                role={interactiveScreenOff ? "slider" : undefined}
                aria-label={
                  interactiveScreenOff
                    ? "Jam HP off"
                    : `HP off dan tidur jam ${formatHour(bedTime)}`
                }
                aria-valuemin={
                  interactiveScreenOff
                    ? relToClock(screenMinRel, wakeHour)
                    : undefined
                }
                aria-valuemax={interactiveScreenOff ? bedTime : undefined}
                aria-valuenow={
                  interactiveScreenOff ? screenOffTime : undefined
                }
                aria-valuetext={
                  interactiveScreenOff ? formatHour(screenOffTime) : undefined
                }
                title={
                  interactiveScreenOff
                    ? "Geser ke kiri untuk memajukan jam HP off"
                    : `HP off dan tidur jam ${formatHour(bedTime)}`
                }
                animate={
                  reduced
                    ? undefined
                    : { scale: activeDrag === "screenOff" ? 1.06 : 1 }
                }
                whileHover={
                  interactiveScreenOff && !reduced && activeDrag !== "screenOff"
                    ? { scale: 1.03 }
                    : undefined
                }
                transition={
                  activeDrag === "screenOff" ? SPRING_SNAP : SPRING_BOUNCY
                }
                onPointerDown={
                  interactiveScreenOff
                    ? (e) => startDrag("screenOff", e)
                    : undefined
                }
                onPointerMove={interactiveScreenOff ? moveDrag : undefined}
                onPointerUp={interactiveScreenOff ? endDrag : undefined}
                onPointerCancel={interactiveScreenOff ? endDrag : undefined}
                onKeyDown={
                  interactiveScreenOff
                    ? handleScreenOffKeyDown
                    : (e) => {
                        if (e.key === "Escape") setOpenTip(null);
                      }
                }
                onClick={() => {
                  if (!interactiveScreenOff) {
                    setOpenTip((prev) =>
                      prev === "screenBed" ? null : "screenBed",
                    );
                  }
                }}
                style={
                  interactiveScreenOff ? { touchAction: "none" } : undefined
                }
                className={`hit-abs absolute top-0 left-0 -translate-x-1/2 h-8 sm:h-9 px-2.5 sm:px-3 rounded-full border inline-flex items-center gap-1 sm:gap-1.5 text-[14px] font-medium tabular whitespace-nowrap transition-colors ${pillSurfaceCls} ${
                  interactiveScreenOff
                    ? activeDrag === "screenOff"
                      ? "cursor-grabbing shadow-float z-20"
                      : "cursor-grab z-10"
                    : "cursor-pointer z-10"
                }`}
              >
                {interactiveScreenOff && whatIfActive ? (
                  <span
                    className={`inline-flex ${pillGripCls} -ml-1`}
                    aria-hidden="true"
                  >
                    <GripVertical
                      size={14}
                      strokeWidth={1.75}
                      absoluteStrokeWidth
                    />
                  </span>
                ) : null}
                <PhoneOff
                  size={15}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  aria-hidden="true"
                />
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-accent shrink-0"
                />
                <Moon
                  size={15}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  aria-hidden="true"
                />
                <span>
                  {compactScreenBed ? "HP & tidur" : "HP off & tidur"}{" "}
                  {formatHour(bedTime)}
                </span>
              </motion.button>
            </div>
          ) : null}

          {/* Penanda HP OFF terpisah */}
          {!heroOnlyCoffee && !mergeScreenAndBed ? (
            <div
              style={{
                left: `${markerLayout.pillPctMap.screenOff}%`,
                top: 10 + markerLayout.rowsMap.screenOff * 44,
              }}
              className={`absolute w-0 h-0 transition-[top] duration-200 ease-out ${rowZCls(
                markerLayout.rowsMap.screenOff,
                activeDrag === "screenOff",
              )}`}
            >
              <span
                aria-hidden="true"
                style={{
                  height: 12 + markerLayout.rowsMap.screenOff * 44,
                  top: -(12 + markerLayout.rowsMap.screenOff * 44),
                }}
                className={`pointer-events-none absolute left-0 -translate-x-1/2 border-l-[1.5px] ${
                  activeDrag === "screenOff"
                    ? `border-solid ${connectorDragCls}`
                    : `border-dashed ${connectorRestCls}`
                }`}
              />

              <motion.button
                type="button"
                role={interactiveScreenOff ? "slider" : undefined}
                aria-label="Jam HP off"
                aria-valuemin={
                  interactiveScreenOff
                    ? relToClock(screenMinRel, wakeHour)
                    : undefined
                }
                aria-valuemax={interactiveScreenOff ? bedTime : undefined}
                aria-valuenow={
                  interactiveScreenOff ? screenOffTime : undefined
                }
                aria-valuetext={
                  interactiveScreenOff ? formatHour(screenOffTime) : undefined
                }
                title={
                  interactiveScreenOff
                    ? "Geser untuk mengubah jam lepas layar (HP off)"
                    : `HP off jam ${formatHour(screenOffTime)}`
                }
                animate={
                  reduced
                    ? undefined
                    : { scale: activeDrag === "screenOff" ? 1.06 : 1 }
                }
                whileHover={
                  interactiveScreenOff && !reduced && activeDrag !== "screenOff"
                    ? { scale: 1.03 }
                    : undefined
                }
                transition={
                  activeDrag === "screenOff" ? SPRING_SNAP : SPRING_BOUNCY
                }
                onPointerDown={
                  interactiveScreenOff
                    ? (e) => startDrag("screenOff", e)
                    : undefined
                }
                onPointerMove={interactiveScreenOff ? moveDrag : undefined}
                onPointerUp={interactiveScreenOff ? endDrag : undefined}
                onPointerCancel={interactiveScreenOff ? endDrag : undefined}
                onKeyDown={
                  interactiveScreenOff
                    ? handleScreenOffKeyDown
                    : (e) => {
                        if (e.key === "Escape") setOpenTip(null);
                      }
                }
                onClick={() => {
                  if (!interactiveScreenOff) {
                    setOpenTip((prev) =>
                      prev === "screenOff" ? null : "screenOff",
                    );
                  }
                }}
                style={
                  interactiveScreenOff ? { touchAction: "none" } : undefined
                }
                className={`hit-abs absolute top-0 left-0 -translate-x-1/2 h-8 sm:h-9 px-2.5 sm:px-3 rounded-full border inline-flex items-center gap-1 sm:gap-1.5 text-[14px] font-medium tabular whitespace-nowrap transition-colors ${pillSurfaceCls} ${
                  interactiveScreenOff
                    ? activeDrag === "screenOff"
                      ? "cursor-grabbing shadow-float z-20"
                      : "cursor-grab z-10"
                    : "cursor-pointer z-10"
                }`}
              >
                {interactiveScreenOff && whatIfActive ? (
                  <span
                    className={`inline-flex ${pillGripCls} -ml-1`}
                    aria-hidden="true"
                  >
                    <GripVertical
                      size={14}
                      strokeWidth={1.75}
                      absoluteStrokeWidth
                    />
                  </span>
                ) : null}
                <PhoneOff
                  size={16}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  aria-hidden="true"
                />
                <span>{formatHour(screenOffTime)}</span>
              </motion.button>
            </div>
          ) : null}

          {/* Penanda TIDUR terpisah */}
          {!heroOnlyCoffee && !mergeScreenAndBed ? (
            <div
              style={{
                left: `${markerLayout.pillPctMap.bed}%`,
                top: 10 + markerLayout.rowsMap.bed * 44,
              }}
              className={`absolute w-0 h-0 transition-[top] duration-200 ease-out ${rowZCls(
                markerLayout.rowsMap.bed,
                false,
              )}`}
            >
              <span
                aria-hidden="true"
                style={{
                  height: 12 + markerLayout.rowsMap.bed * 44,
                  top: -(12 + markerLayout.rowsMap.bed * 44),
                }}
                className={`pointer-events-none absolute left-0 -translate-x-1/2 border-l-[1.5px] border-dashed ${connectorRestCls}`}
              />
              <button
                type="button"
                aria-label={`Waktu tidur ${formatHour(bedTime)}`}
                title={`Target tidur jam ${formatHour(bedTime)}`}
                onClick={() =>
                  setOpenTip((prev) => (prev === "bed" ? null : "bed"))
                }
                onKeyDown={(e) => {
                  if (e.key === "Escape") setOpenTip(null);
                }}
                className={`hit-abs btn-press absolute top-0 left-0 -translate-x-1/2 h-8 sm:h-9 px-2.5 sm:px-3 rounded-full border inline-flex items-center gap-1 sm:gap-1.5 text-[14px] font-medium tabular cursor-pointer whitespace-nowrap z-10 transition-colors ${pillSurfaceCls}`}
              >
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-accent shrink-0"
                />
                <Moon
                  size={16}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  aria-hidden="true"
                />
                <span>{formatHour(bedTime)}</span>
              </button>
            </div>
          ) : null}
        </div>
        ) : null}
      </div>

      {/* Tooltip penjelas penanda — radius tegas 4px (DESIGN 4.2) */}
      <AnimatePresence initial={false}>
        {tipMessage ? (
          <motion.div
            key="marker-tip"
            role="status"
            initial={reduced ? false : { opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={reduced ? undefined : { opacity: 0, y: -4, height: 0 }}
            transition={
              reduced ? { duration: 0.01 } : { duration: 0.2, ease: EASE_OUT }
            }
            className="overflow-hidden"
          >
            <div
              className={`rounded-[4px] border shadow-float px-4 py-2.5 text-[14px] flex items-center justify-between gap-3 ${
                onStage
                  ? "bg-stage-well text-on-stage border-stage-line"
                  : "bg-surface text-ink border-border"
              }`}
            >
              <span>{tipMessage}</span>
              <button
                type="button"
                onClick={() => {
                  setOpenTip(null);
                  setOpenTaskTip(null);
                }}
                className="text-[14px] font-medium text-ink-2 hover:text-ink cursor-pointer shrink-0"
              >
                Tutup
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
