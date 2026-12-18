"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  BatteryTimeline,
  type TimelineTaskMarker,
} from "@/components/battery/BatteryTimeline";
import { type EngineResult, type HourRow, type Zone, zoneOf } from "@/lib/engine/engine";
import {
  describeRedZoneOnset,
  formatHour,
  formatPct,
  summarizeBattery,
  topRowDrains,
  ZONE_LABEL,
} from "@/lib/format";
import { EASE_OUT, SPRING_SNAP } from "@/lib/motion";

function computeChargeDelays(
  current: number[],
  previous: number[],
): { delays: (number | null)[]; hasImproved: boolean } {
  const delays: (number | null)[] = [];
  let order = 0;
  for (let i = 0; i < current.length; i++) {
    if (current[i] > (previous[i] ?? current[i]) + 1) {
      delays.push(Math.min(280, order * 16));
      order += 1;
    } else {
      delays.push(null);
    }
  }
  return { delays, hasImproved: order > 0 };
}

/**
 * Tata letak label penunjuk atas ("Sekarang" & "Tidur") berbasis lebar piksel nyata
 * agar label selalu di dalam `[0, trackWidth]` dan TIDAK PERNAH saling bertumpuk
 * pada jam apa pun (00.00–23.59) maupun lebar layar kecil (360px–375px).
 */
interface TopMarkerLayout {
  nowText: string;
  bedText: string;
  nowLeftPx: number;
  bedLeftPx: number;
  nowElevated: boolean;
}

function estimateLabelWidthPx(text: string): number {
  return Math.ceil(text.length * 7.8 + 6);
}

function layoutTopMarkers(opts: {
  showNow: boolean;
  showBed: boolean;
  nowPct: number;
  bedPct: number;
  trackWidth: number;
  nowLong: string;
  bedLong: string;
  compact: boolean;
}): TopMarkerLayout {
  const safeW = Math.max(220, opts.trackWidth);
  const gap = 8;

  let nowText = opts.compact ? opts.nowLong : opts.nowLong;
  let bedText = opts.compact ? "Tidur" : opts.bedLong;

  const placeSingle = (pct: number, text: string) => {
    const w = estimateLabelWidthPx(text);
    const anchor = (Math.max(0, Math.min(100, pct)) / 100) * safeW;
    return Math.max(0, Math.min(safeW - w, anchor - w / 2));
  };

  if (!opts.showNow || !opts.showBed) {
    return {
      nowText,
      bedText,
      nowLeftPx: opts.showNow ? placeSingle(opts.nowPct, nowText) : 0,
      bedLeftPx: opts.showBed ? placeSingle(opts.bedPct, bedText) : 0,
      nowElevated: false,
    };
  }

  const solvePair = (nText: string, bText: string) => {
    const nowW = estimateLabelWidthPx(nText);
    const bedW = estimateLabelWidthPx(bText);
    let nowL = placeSingle(opts.nowPct, nText);
    let bedL = placeSingle(opts.bedPct, bText);

    const nowIsLeft = opts.nowPct <= opts.bedPct;
    const leftL = nowIsLeft ? nowL : bedL;
    const leftW = nowIsLeft ? nowW : bedW;
    const rightL = nowIsLeft ? bedL : nowL;
    const rightW = nowIsLeft ? bedW : nowW;

    const overlap = leftL + leftW + gap - rightL;
    if (overlap <= 0) {
      return { ok: true, nowL, bedL };
    }

    // Coba dorong berlawanan arah secara simetris dalam batas [0, safeW]
    let nextLeft = Math.max(0, leftL - Math.ceil(overlap / 2));
    let nextRight = Math.min(safeW - rightW, rightL + Math.ceil(overlap / 2));

    // Jika masih kurang, habiskan sisa ruang ke kiri atau ke kanan
    const rem1 = nextLeft + leftW + gap - nextRight;
    if (rem1 > 0) {
      const pullLeft = Math.min(nextLeft, rem1);
      nextLeft -= pullLeft;
      const rem2 = rem1 - pullLeft;
      if (rem2 > 0) {
        const pushRight = Math.min(safeW - rightW - nextRight, rem2);
        nextRight += pushRight;
      }
    }

    const finalOverlap = nextLeft + leftW + gap - nextRight;
    nowL = nowIsLeft ? nextLeft : nextRight;
    bedL = nowIsLeft ? nextRight : nextLeft;

    // Pastikan garis penunjuk tetap terhubung dekat dengan teksnya sendiri (tidak melenceng jauh ke label tetangga)
    const nowAnchor = (Math.max(0, Math.min(100, opts.nowPct)) / 100) * safeW;
    const bedAnchor = (Math.max(0, Math.min(100, opts.bedPct)) / 100) * safeW;
    const nowAligned = nowAnchor >= nowL - 10 && nowAnchor <= nowL + nowW + 10;
    const bedAligned = bedAnchor >= bedL - 10 && bedAnchor <= bedL + bedW + 10;

    return { ok: finalOverlap <= 0 && nowAligned && bedAligned, nowL, bedL };
  };

  // Percobaan 1: label penuh (di mobile "Tidur" sudah ringkas)
  const try1 = solvePair(nowText, bedText);
  if (try1.ok) {
    return {
      nowText,
      bedText,
      nowLeftPx: try1.nowL,
      bedLeftPx: try1.bedL,
      nowElevated: false,
    };
  }

  // Percobaan 2: ringkas kedua label ("Sekarang" & "Tidur")
  nowText = "Sekarang";
  bedText = "Tidur";
  const try2 = solvePair(nowText, bedText);
  if (try2.ok) {
    return {
      nowText,
      bedText,
      nowLeftPx: try2.nowL,
      bedLeftPx: try2.bedL,
      nowElevated: false,
    };
  }

  // Percobaan 3: terlalu berdekatan di layar sangat sempit → naikkan "Sekarang" satu tingkat vertikal
  return {
    nowText: opts.nowLong,
    bedText: "Tidur",
    nowLeftPx: placeSingle(opts.nowPct, opts.nowLong),
    bedLeftPx: placeSingle(opts.bedPct, "Tidur"),
    nowElevated: true,
  };
}

const ZONE_RANK: Record<Zone, number> = {
  Kritis: 0,
  Rendah: 1,
  Stabil: 2,
  Puncak: 3,
};

function lightCellBgClass(row: HourRow): string {
  if (row.phase === "sleep") return "bg-cell-tidur";
  switch (row.zone) {
    case "Puncak":
      return "bg-cell-segar";
    case "Stabil":
      return "bg-cell-cukup";
    case "Rendah":
      return "bg-cell-lelah";
    case "Kritis":
      return "bg-cell-habis";
  }
}

function stageCellBgClass(row: HourRow): string {
  if (row.phase === "sleep") return "cell-sleep-hatch";
  switch (row.zone) {
    case "Puncak":
      return "bg-stage-segar cell-sheen cell-glow-segar";
    case "Stabil":
      return "bg-stage-cukup cell-sheen cell-glow-cukup";
    case "Rendah":
      return "bg-stage-lelah cell-sheen cell-glow-lelah";
    case "Kritis":
      return "bg-accent cell-sheen cell-habis-pattern cell-glow-habis";
  }
}

interface BatteryCellProps {
  row: HourRow;
  compareRow?: HourRow;
  index: number;
  onStage: boolean;
  showGhost: boolean;
  chargeWaveDelayMs: number | null;
  chargeWaveKey: number;
  isCurrentHour: boolean;
  isSelected: boolean;
  isDragging: boolean;
  isFocused: boolean;
  animateEntrance: boolean;
  dimmed?: boolean;
  readOnly?: boolean;
  onSelect: (index: number) => void;
  onHover: (index: number | null) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => void;
  buttonRef: (el: HTMLButtonElement | null) => void;
}

const BatteryCell = memo(function BatteryCell({
  row,
  compareRow,
  index,
  onStage,
  showGhost,
  chargeWaveDelayMs,
  chargeWaveKey,
  isCurrentHour,
  isSelected,
  isDragging,
  isFocused,
  animateEntrance,
  dimmed = false,
  readOnly = false,
  onSelect,
  onHover,
  onKeyDown,
  buttonRef,
}: BatteryCellProps) {
  const reduced = useReducedMotion();
  const activeRow = compareRow ?? row;

  const improved =
    compareRow !== undefined &&
    activeRow.phase === "awake" &&
    row.phase === "awake" &&
    ZONE_RANK[compareRow.zone] > ZONE_RANK[row.zone];
  const worsened =
    compareRow !== undefined &&
    activeRow.phase === "awake" &&
    row.phase === "awake" &&
    ZONE_RANK[compareRow.zone] < ZONE_RANK[row.zone];

  const zoneText =
    activeRow.phase === "sleep" ? "Tidur" : ZONE_LABEL[activeRow.zone];

  const fillCls = onStage
    ? stageCellBgClass(activeRow)
    : lightCellBgClass(activeRow);

  // M3: sel mengisi daya (sweep kilau berurutan 16ms/sel, hanya saat membaik & tidak sedang drag)
  const shouldSweep =
    !reduced && !isDragging && !dimmed && chargeWaveDelayMs !== null && activeRow.phase === "awake";

  const hoverCls = readOnly
    ? ""
    : onStage
      ? "hover:outline hover:outline-1 hover:outline-on-stage-2"
      : "hover:outline hover:outline-1 hover:outline-ink-2";

  const selectedCls =
    !readOnly && isSelected
      ? onStage
        ? "outline-2 outline-focus-stage outline-offset-2 z-10"
        : activeRow.zone === "Kritis" && activeRow.phase === "awake"
          ? "outline-2 outline-accent outline-offset-2 z-10"
          : "outline-2 outline-ink outline-offset-2 z-10"
      : "";

  const compareOutlineCls = improved
    ? onStage
      ? "border border-dashed border-on-stage/90 sm:border-0 sm:outline-2 sm:outline-dashed sm:outline-on-stage sm:-outline-offset-2"
      : "border border-dashed border-ink sm:border-2"
    : worsened
      ? "border border-dashed border-accent sm:border-0 sm:outline-2 sm:outline-dashed sm:outline-accent sm:-outline-offset-2"
      : "";

  const dimmedCls = dimmed ? "opacity-[0.2] saturate-50" : "opacity-100";

  const commonClass = `relative flex-1 min-w-0 h-full rounded-[3px] sm:rounded-[6px] ${
    readOnly ? "cursor-default" : "cursor-pointer"
  } flex items-center justify-center overflow-hidden ${fillCls} ${dimmedCls} ${
    isDragging
      ? ""
      : "transition-[background-color,opacity] duration-[var(--dur-select)] ease-[var(--ease-out)]"
  } ${hoverCls} ${compareOutlineCls} ${selectedCls}`.trim();

  // M18 / stage-compare: sel "hantu" (outline 1px stage-line tanpa isi di belakang keadaan sesudah)
  const ghostBehind =
    showGhost && compareRow !== undefined && row.energy !== compareRow.energy;

  const innerContent = (
    <>
      <span
        aria-hidden="true"
        className="sm:hidden absolute -top-2 -bottom-2 inset-x-0"
      />
      {shouldSweep ? (
        <span
          key={`sweep-${chargeWaveKey}`}
          aria-hidden="true"
          style={
            {
              "--charge-delay": `${chargeWaveDelayMs}ms`,
            } as React.CSSProperties
          }
          className="cell-charge-sweep pointer-events-none absolute inset-0"
        />
      ) : null}
      {isCurrentHour ? (
        <span
          aria-hidden="true"
          className={`absolute top-0 inset-x-0 h-[3px] rounded-t-[3px] sm:rounded-t-[6px] z-10 ${
            onStage ? "bg-on-stage" : "bg-ink"
          }`}
        />
      ) : null}
      {improved ? (
        <ArrowUp
          size={14}
          strokeWidth={2}
          absoluteStrokeWidth
          aria-hidden="true"
          className={`relative z-10 hidden sm:block ${
            onStage
              ? activeRow.zone === "Puncak"
                ? "text-stage"
                : "text-on-stage"
              : activeRow.zone === "Puncak"
                ? "text-on-ink"
                : "text-ink"
          }`}
        />
      ) : null}
      {worsened ? (
        <ArrowDown
          size={14}
          strokeWidth={2}
          absoluteStrokeWidth
          aria-hidden="true"
          className={`relative z-10 hidden sm:block ${onStage ? "text-on-stage" : "text-ink"}`}
        />
      ) : null}
      {/* Pembeda bentuk non-warna (aksesibilitas buta warna / skala abu-abu) */}
      {activeRow.phase === "awake" && activeRow.zone === "Kritis" ? (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-1 sm:bottom-1.5 left-1/2 -translate-x-1/2 z-10 w-[4px] h-[4px] sm:w-[5px] sm:h-[5px] rotate-45 ${
            onStage ? "bg-on-stage/90" : "bg-on-ink/90"
          }`}
        />
      ) : activeRow.phase === "awake" && activeRow.zone === "Rendah" ? (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-1 sm:bottom-1.5 left-1/2 -translate-x-1/2 z-10 w-[5px] sm:w-2.5 h-[2px] rounded-full ${
            onStage ? "bg-on-stage-2/80" : "bg-ink-2/70"
          }`}
        />
      ) : null}
    </>
  );

  return (
    <div className="relative flex-1 min-w-0 h-full flex items-center">
      {/* Sel hantu (M18 / stage-compare — DESIGN 7 & 9.2) tanpa meluber ke celah sel tetangga */}
      {ghostBehind ? (
        <motion.span
          aria-hidden="true"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.24, ease: EASE_OUT }}
          className="pointer-events-none absolute inset-0 translate-y-[3px] rounded-[3px] sm:rounded-[6px] border border-stage-line"
        />
      ) : null}

      {readOnly ? (
        <span
          aria-hidden="true"
          style={
            {
              "--bit-delay": `${-(index * 0.14).toFixed(2)}s`,
            } as React.CSSProperties
          }
          className={commonClass}
        >
          {innerContent}
        </span>
      ) : animateEntrance && !reduced ? (
        <motion.button
          ref={buttonRef}
          type="button"
          tabIndex={isFocused ? 0 : -1}
          aria-label={`Jam ${formatHour(activeRow.clock)}, energi ${Math.round(activeRow.energy)}%, ${zoneText.toLowerCase()}`}
          aria-pressed={isSelected}
          initial={{ opacity: 0.45, scaleY: 0.88 }}
          animate={{ opacity: 1, scaleY: 1 }}
          transition={{
            duration: 0.18,
            delay: index * 0.016,
            ease: EASE_OUT,
          }}
          style={
            {
              transformOrigin: "50% 100%",
              "--bit-delay": `${-(index * 0.14).toFixed(2)}s`,
            } as React.CSSProperties
          }
          onClick={() => onSelect(index)}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") onHover(index);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") onHover(null);
          }}
          onKeyDown={(e) => onKeyDown(e, index)}
          className={commonClass}
        >
          {innerContent}
        </motion.button>
      ) : (
        <button
          ref={buttonRef}
          type="button"
          tabIndex={isFocused ? 0 : -1}
          aria-label={`Jam ${formatHour(activeRow.clock)}, energi ${Math.round(activeRow.energy)}%, ${zoneText.toLowerCase()}`}
          aria-pressed={isSelected}
          style={
            {
              "--bit-delay": `${-(index * 0.14).toFixed(2)}s`,
            } as React.CSSProperties
          }
          onClick={() => onSelect(index)}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") onHover(index);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") onHover(null);
          }}
          onKeyDown={(e) => onKeyDown(e, index)}
          className={commonClass}
        >
          {innerContent}
        </button>
      )}
    </div>
  );
});

export type BatteryVariant =
  | "stage-full"
  | "stage-hero"
  | "stage-annotated"
  | "stage-compare"
  | "full"
  | "hero"
  | "static";

export interface Battery24Props {
  result: EngineResult;
  compareResult?: EngineResult | null;
  bedTime: number;
  screenOffTime: number;
  currentClock?: number | null;
  isDragging?: boolean;
  variant?: BatteryVariant;
  animateEntrance?: boolean;
  onOpenDetail?: () => void;
  lastCaffeineTime?: number | null;
  napTime?: number | null;
  napMinutes?: number;
  tasks?: TimelineTaskMarker[];
  whatIfActive?: boolean;
  showCoffeeDragHint?: boolean;
  hideLegend?: boolean;
  /** Nyalakan sel sampai indeks ini saja (sel setelahnya redup) — dipakai scrollytelling landing */
  revealUntilIndex?: number | null;
  /** Mode lihat saja: tanpa tombol sel interaktif, tanpa tooltip, tanpa jalur penanda pil */
  readOnly?: boolean;
  onCoffeeChange?: (time: number | null) => void;
  onScreenOffChange?: (time: number) => void;
  onNapChange?: (next: { time?: number; minutes: number }) => void;
  onDragStateChange?: (dragging: boolean) => void;
}

const STAGE_LEGEND_ITEMS = [
  { label: "Segar", cls: "bg-stage-segar" },
  { label: "Cukup", cls: "bg-stage-cukup" },
  { label: "Mulai lelah", cls: "bg-stage-lelah" },
  { label: "Kehabisan", cls: "bg-accent" },
  { label: "Tidur", cls: "cell-sleep-hatch" },
] as const;

const LIGHT_LEGEND_ITEMS = [
  { label: "Segar", cls: "bg-cell-segar" },
  { label: "Cukup", cls: "bg-cell-cukup" },
  { label: "Mulai lelah", cls: "bg-cell-lelah" },
  { label: "Kehabisan", cls: "bg-cell-habis" },
  { label: "Tidur", cls: "bg-cell-tidur" },
] as const;

/**
 * Instrumen Baterai 24 Sel (DESIGN.md v2 bagian 7 & FRONTEND.md 9.1):
 * Mendukung seluruh 5 varian resmi (`stage-full`, `stage-hero`, `stage-annotated`, `stage-compare`, `mini`)
 * plus alias kompatibilitas (`full`, `hero`, `static`), momen gerak M3/M4/M7/M18,
 * roving tabindex clamp 0..23, tooltip instan, legenda pada permukaan yang sama, dan tabel sr-only.
 */
export function Battery24({
  result,
  compareResult,
  bedTime,
  screenOffTime,
  currentClock = null,
  isDragging = false,
  variant = "stage-full",
  animateEntrance = false,
  lastCaffeineTime,
  napTime = 13,
  napMinutes = 0,
  tasks = [],
  whatIfActive = false,
  showCoffeeDragHint = false,
  hideLegend = false,
  revealUntilIndex = null,
  readOnly = false,
  onCoffeeChange,
  onScreenOffChange,
  onNapChange,
  onDragStateChange,
}: Battery24Props) {
  const reduced = useReducedMotion();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [internalDragging, setInternalDragging] = useState(false);
  const [inViewport, setInViewport] = useState(true);
  const [batteryWidth, setBatteryWidth] = useState(320);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // G6: Jeda gelombang LED ketika baterai berada di luar viewport agar 60fps tetap mulus
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const cleanups: (() => void)[] = [];
    if (typeof IntersectionObserver !== "undefined") {
      const obs = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) setInViewport(entry.isIntersecting);
        },
        { rootMargin: "160px 0px" },
      );
      obs.observe(el);
      cleanups.push(() => obs.disconnect());
    }

    if (typeof ResizeObserver !== "undefined") {
      const measure = () => {
        const w = el.getBoundingClientRect().width;
        if (w > 0) setBatteryWidth(Math.max(220, w - 10));
      };
      measure();
      const ro = new ResizeObserver((entries) => {
        const w = entries[0]?.contentRect.width;
        if (w && w > 0) setBatteryWidth(Math.max(220, w - 10));
      });
      ro.observe(el);
      cleanups.push(() => ro.disconnect());
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, []);

  const isStage = variant !== "static";
  const isHero = variant === "stage-hero" || variant === "hero";
  const isAnnotated = variant === "stage-annotated";
  const isCompareVariant = variant === "stage-compare";
  const isFull = variant === "stage-full" || variant === "full";

  const displayedResult = compareResult ?? result;
  const activeIndex = hoverIndex ?? selectedIndex;
  const effectiveDragging = isDragging || internalDragging;
  const wakeHour = displayedResult.rows[0]?.clock ?? 6;
  const isSimulating = whatIfActive || isCompareVariant || Boolean(compareResult);

  // M3: deteksi sel mana yang energinya meningkat dari render sebelumnya untuk sapuan berurutan 16ms/sel
  const curEnergies = useMemo(
    () => displayedResult.rows.map((r) => Math.round(r.energy)),
    [displayedResult.rows],
  );
  const [chargeState, setChargeState] = useState<{
    prev: number[];
    delays: (number | null)[];
    waveKey: number;
  }>({
    prev: curEnergies,
    delays: Array.from({ length: 24 }, () => null),
    waveKey: 0,
  });

  const energiesChanged = curEnergies.some((e, i) => e !== chargeState.prev[i]);
  if (energiesChanged) {
    const { delays, hasImproved } = computeChargeDelays(
      curEnergies,
      chargeState.prev,
    );
    setChargeState({
      prev: curEnergies,
      delays,
      waveKey: hasImproved ? chargeState.waveKey + 1 : chargeState.waveKey,
    });
  }

  const currentIdx = useMemo(() => {
    if (currentClock === null) return -1;
    const targetHour = Math.floor(((currentClock % 24) + 24) % 24);
    return displayedResult.rows.findIndex(
      (r) => Math.floor(r.clock) === targetHour,
    );
  }, [currentClock, displayedResult.rows]);

  const handleSelect = useCallback((idx: number) => {
    setFocusedIndex(idx);
    setSelectedIndex((prev) => (prev === idx ? null : idx));
  }, []);

  // Roving tabindex clamp 0..23
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
      let next: number | null = null;
      if (e.key === "ArrowRight") next = Math.min(23, idx + 1);
      else if (e.key === "ArrowLeft") next = Math.max(0, idx - 1);
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = 23;
      else if (e.key === "Escape") {
        setSelectedIndex(null);
        setHoverIndex(null);
        return;
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev === idx ? null : idx));
        return;
      }

      if (next !== null) {
        e.preventDefault();
        setFocusedIndex(next);
        setSelectedIndex(next);
        cellRefs.current[next]?.focus();
      }
    },
    [],
  );

  const handleTimelineDrag = useCallback(
    (dragging: boolean) => {
      setInternalDragging(dragging);
      onDragStateChange?.(dragging);
    },
    [onDragStateChange],
  );

  const tooltipRow =
    activeIndex !== null ? displayedResult.rows[activeIndex] : null;
  const tooltipBaseRow =
    activeIndex !== null && compareResult ? result.rows[activeIndex] : null;
  const summaryText = useMemo(
    () => summarizeBattery(displayedResult, bedTime),
    [displayedResult, bedTime],
  );

  const tooltipPercentLeft =
    activeIndex !== null
      ? Math.max(12, Math.min(88, ((activeIndex + 0.5) / 24) * 100))
      : 50;

  // Tinggi bodi baterai resmi DESIGN 7: 112px desktop / 76px–80px mobile
  const heightCls = "h-[74px] sm:h-[84px] md:h-[112px]";

  const interactiveCoffee =
    Boolean(onCoffeeChange) &&
    (isHero || ((isFull || isCompareVariant) && whatIfActive));
  const interactiveScreenOff =
    Boolean(onScreenOffChange) && (isFull || isCompareVariant) && whatIfActive;
  const interactiveNap =
    Boolean(onNapChange) && (isFull || isCompareVariant) && whatIfActive;

  const resolvedCoffeeTime =
    lastCaffeineTime !== undefined
      ? lastCaffeineTime
      : isHero
        ? 16
        : displayedResult.caffeineAtBed > 0
          ? displayedResult.caffeineCutoff
          : undefined;

  const legendItems = isStage ? STAGE_LEGEND_ITEMS : LIGHT_LEGEND_ITEMS;
  const sleepStartIdx = displayedResult.rows.findIndex((r) => r.phase === "sleep");
  const bedIdx = useMemo(() => {
    if (sleepStartIdx >= 0) return sleepStartIdx;
    const targetH = Math.floor(((bedTime % 24) + 24) % 24);
    return displayedResult.rows.findIndex((r) => Math.floor(r.clock) === targetH);
  }, [sleepStartIdx, displayedResult.rows, bedTime]);

  const showNowMarker = currentIdx >= 0;
  const showBedMarker = isFull && bedIdx >= 0;
  const markersSameCell = showNowMarker && showBedMarker && currentIdx === bedIdx;
  const nowPct = showNowMarker ? ((currentIdx + 0.5) / 24) * 100 : 0;
  const bedPct = showBedMarker ? ((bedIdx + 0.5) / 24) * 100 : 0;
  const topMarkersLayout = useMemo(
    () =>
      layoutTopMarkers({
        showNow: showNowMarker && !markersSameCell,
        showBed: showBedMarker && !markersSameCell,
        nowPct,
        bedPct,
        trackWidth: batteryWidth,
        nowLong: `Sekarang ${currentClock !== null ? formatHour(currentClock) : ""}`.trim(),
        bedLong: `Tidur ${formatHour(bedTime)}`,
        compact: batteryWidth < 460,
      }),
    [
      showNowMarker,
      showBedMarker,
      markersSameCell,
      nowPct,
      bedPct,
      batteryWidth,
      currentClock,
      bedTime,
    ],
  );

  const instanceId = useId();
  const redSpan = useMemo(() => {
    if (!isFull) return null;
    const span = describeRedZoneOnset(displayedResult, bedTime).bracketSpan;
    if (!span) return null;
    if (revealUntilIndex !== null && revealUntilIndex < span.startIdx) {
      return null;
    }
    return span;
  }, [isFull, displayedResult, bedTime, revealUntilIndex]);

  return (
    <div
      ref={containerRef}
      data-offscreen={inViewport ? undefined : "true"}
      className="relative flex flex-col gap-2.5 min-w-0 w-full"
    >
      {/* Anotasi atas untuk varian `stage-annotated`: diposisikan tepat di sumbu X sel targetnya tanpa bertabrakan */}
      {isAnnotated ? (
        <div
          aria-hidden="true"
          className="hidden md:block relative h-11 pr-2.5 text-[14px] text-on-stage-2"
        >
          {currentIdx >= 0 ? (
            <div
              style={{ left: `${((currentIdx + 0.5) / 24) * 100}%` }}
              className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center gap-1"
            >
              <span className="font-medium text-on-stage whitespace-nowrap">
                Penunjuk sekarang
              </span>
              <span className="h-4 border-l border-on-stage-2" />
            </div>
          ) : null}

          <div
            style={{ left: `${(11.5 / 24) * 100}%` }}
            className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center gap-1"
          >
            <span className="font-medium text-on-stage whitespace-nowrap">
              Satu sel = satu jam
            </span>
            <span className="h-4 border-l border-on-stage-2" />
          </div>

          <div
            style={{
              left: `${((Math.min(22, (sleepStartIdx >= 0 ? sleepStartIdx : 17) + 3) + 0.5) / 24) * 100}%`,
            }}
            className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center gap-1"
          >
            <span className="font-medium text-on-stage whitespace-nowrap">
              Sel tidur mengisi ulang
            </span>
            <span className="h-4 border-l border-on-stage-2" />
          </div>
        </div>
      ) : null}

      {/* Tooltip instan L4: di luar wadah penunjuk atas agar penunjuk "Sekarang"/"Tidur" tidak terlepas dari bodi baterai saat sel diketuk di mobile */}
      <AnimatePresence>
        {tooltipRow ? (
          <motion.div
            key="cell-tooltip"
            role="status"
            initial={reduced ? false : { opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: 2, scale: 0.98 }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.16, ease: EASE_OUT }}
            style={{ left: `${tooltipPercentLeft}%` }}
            className="sm:absolute sm:top-0 sm:-translate-y-full sm:-translate-x-1/2 sm:w-max sm:max-w-[300px] z-30 rounded-[4px] bg-surface text-ink border border-border shadow-float px-3.5 py-2.5 pointer-events-none"
          >
            <p className="text-[15px] font-medium text-ink tabular">
              {formatHour(tooltipRow.clock)} · {formatPct(tooltipRow.energy)} ·{" "}
              {tooltipRow.phase === "sleep"
                ? "Tidur"
                : ZONE_LABEL[tooltipRow.zone]}
            </p>
            <p className="text-[14px] text-ink-2 mt-0.5 hyphen-narrow tabular">
              {tooltipBaseRow ? (
                <>
                  Jadi {formatPct(tooltipRow.energy)} (sebelumnya{" "}
                  {formatPct(tooltipBaseRow.energy)}).{" "}
                </>
              ) : null}
              {tooltipRow.phase === "sleep"
                ? `Pengisian tidur +${Math.round(tooltipRow.boost)}%`
                : (() => {
                    const drains = topRowDrains(tooltipRow);
                    const drainStr = drains
                      .map((d) => `${d.label} −${Math.round(d.value)}`)
                      .join(" · ");
                    const boostStr =
                      tooltipRow.boost >= 0.5
                        ? ` · Dorongan +${Math.round(tooltipRow.boost)}`
                        : "";
                    return `${drainStr || "Pengurasan ringan"}${boostStr}`;
                  })()}
            </p>
            <span
              aria-hidden="true"
              className="hidden sm:block absolute left-1/2 -bottom-[5px] -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-surface border-r border-b border-border"
            />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div
        className={`relative ${
          showNowMarker || showBedMarker
            ? topMarkersLayout.nowElevated
              ? "pt-14"
              : "pt-10"
            : "pt-1"
        } overflow-visible`}
      >
        {/* ④ Penunjuk atas "Sekarang" & "Tidur": garis tepat di sumbu jam, label dijamin tidak saling menumpuk */}
        {showNowMarker || showBedMarker ? (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-0 left-0 right-2 sm:right-2.5 ${
              topMarkersLayout.nowElevated ? "h-14" : "h-10"
            } z-20`}
          >
            {(() => {
              const markerMotionCls =
                reduced || effectiveDragging
                  ? ""
                  : "transition-[left,transform] duration-[var(--dur-base)] ease-[var(--ease-out)]";
              const safeW = Math.max(220, batteryWidth);

              if (markersSameCell) {
                const sameText = `Sekarang · Tidur ${formatHour(bedTime)}`;
                const w = estimateLabelWidthPx(sameText);
                const anchor = (Math.max(0, Math.min(100, nowPct)) / 100) * safeW;
                const leftPx = Math.max(0, Math.min(safeW - w, anchor - w / 2));
                const leftPct = (leftPx / safeW) * 100;
                return (
                  <>
                    <span
                      data-marker-label="now-bed"
                      style={{ left: `${leftPct.toFixed(2)}%` }}
                      className={`absolute bottom-[22px] text-[14px] font-medium leading-none whitespace-nowrap tabular ${markerMotionCls} ${
                        isStage ? "text-on-stage" : "text-ink"
                      }`}
                    >
                      {sameText}
                    </span>
                    <div
                      data-marker-stem="now-bed"
                      style={{ left: `${nowPct}%` }}
                      className={`absolute bottom-0 -translate-x-1/2 flex flex-col items-center ${markerMotionCls}`}
                    >
                      <svg
                        width="8"
                        height="6"
                        viewBox="0 0 8 6"
                        aria-hidden="true"
                        className="shrink-0"
                      >
                        <polygon
                          points="0,0 8,0 4,6"
                          fill={isStage ? "var(--on-stage)" : "var(--ink)"}
                        />
                      </svg>
                      <span
                        className={`w-[2px] h-3 ${isStage ? "bg-on-stage" : "bg-ink"}`}
                      />
                    </div>
                  </>
                );
              }

              const nowLeftPct = (topMarkersLayout.nowLeftPx / safeW) * 100;
              const bedLeftPct = (topMarkersLayout.bedLeftPx / safeW) * 100;

              return (
                <>
                  {showNowMarker ? (
                    <>
                      <span
                        data-marker-label="now"
                        style={{ left: `${nowLeftPct.toFixed(2)}%` }}
                        className={`absolute ${
                          topMarkersLayout.nowElevated
                            ? "bottom-[38px]"
                            : "bottom-[22px]"
                        } text-[14px] font-medium leading-none whitespace-nowrap tabular ${markerMotionCls} ${
                          isStage ? "text-on-stage-2" : "text-ink"
                        }`}
                      >
                        {topMarkersLayout.nowText}
                      </span>
                      <div
                        data-marker-stem="now"
                        style={{ left: `${nowPct}%` }}
                        className={`absolute bottom-0 -translate-x-1/2 flex flex-col items-center ${markerMotionCls}`}
                      >
                        <svg
                          width="8"
                          height="6"
                          viewBox="0 0 8 6"
                          aria-hidden="true"
                          className="shrink-0"
                        >
                          <polygon
                            points="0,0 8,0 4,6"
                            fill={isStage ? "var(--on-stage)" : "var(--ink)"}
                          />
                        </svg>
                        <span
                          className={`w-[2px] ${
                            topMarkersLayout.nowElevated ? "h-7" : "h-3"
                          } ${isStage ? "bg-on-stage" : "bg-ink"}`}
                        />
                      </div>
                    </>
                  ) : null}

                  {showBedMarker ? (
                    <>
                      <span
                        data-marker-label="bed"
                        style={{ left: `${bedLeftPct.toFixed(2)}%` }}
                        className={`absolute bottom-[20px] text-[14px] font-medium leading-none whitespace-nowrap tabular ${markerMotionCls} ${
                          isStage ? "text-on-stage-2" : "text-ink-2"
                        }`}
                      >
                        {topMarkersLayout.bedText}
                      </span>
                      <div
                        data-marker-stem="bed"
                        style={{ left: `${bedPct}%` }}
                        className={`absolute bottom-0 -translate-x-1/2 flex flex-col items-center ${markerMotionCls}`}
                      >
                        <span
                          className={`w-[1.5px] h-4 ${isStage ? "bg-on-stage-2" : "bg-ink-2"}`}
                        />
                      </div>
                    </>
                  ) : null}
                </>
              );
            })()}
          </div>
        ) : null}

        {/* ⑤ Bodi baterai (112px desktop / 74px mobile, garis 2px on-stage-2, radius 12/18px, padding 4/6px, stage-well) + ⑥ Tutup */}
        <div className="flex items-center overflow-visible min-w-0 w-full">
          <div
            role="group"
            aria-label="Baterai energi 24 jam"
            data-zone={zoneOf(displayedResult.energyAtBed)}
            className={`flex-1 min-w-0 ${heightCls} rounded-[12px] sm:rounded-[18px] p-[4px] sm:p-[6px] flex gap-[2px] sm:gap-1 overflow-visible ${
              isStage
                ? "bg-stage-well border-2 border-on-stage-2 battery-well-stage"
                : "bg-surface border-[2.5px] border-ink"
            }`}
          >
            {result.rows.map((row, i) => (
              <BatteryCell
                key={row.h}
                row={row}
                compareRow={compareResult?.rows[i]}
                index={i}
                onStage={isStage}
                showGhost={isSimulating && isStage}
                chargeWaveDelayMs={chargeState.delays[i]}
                chargeWaveKey={chargeState.waveKey}
                isCurrentHour={i === currentIdx}
                isSelected={!readOnly && selectedIndex === i}
                isDragging={effectiveDragging}
                isFocused={!readOnly && focusedIndex === i}
                animateEntrance={animateEntrance}
                dimmed={revealUntilIndex !== null && i > revealUntilIndex}
                readOnly={readOnly}
                onSelect={handleSelect}
                onHover={setHoverIndex}
                onKeyDown={handleKeyDown}
                buttonRef={(el) => {
                  cellRefs.current[i] = el;
                }}
              />
            ))}
          </div>
          <div
            aria-hidden="true"
            className={`w-2 sm:w-2.5 h-8 sm:h-10 rounded-r-[4px] sm:rounded-r-[6px] shrink-0 ${
              isStage ? "bg-on-stage-2" : "bg-ink"
            }`}
          />
        </div>

        {/* Kurung bawah tipis "zona merah" sebelum tidur (DESIGN 9.5: meluncur mulus lewat layout FLIP) */}
        <LayoutGroup id={instanceId}>
          <AnimatePresence initial={false}>
            {isFull && redSpan ? (
              <motion.div
                key="red-zone-track"
                aria-hidden="true"
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={
                  reduced ? { duration: 0.01 } : { duration: 0.18, ease: EASE_OUT }
                }
                className="mt-1 mr-2 sm:mr-2.5 px-[4px] sm:px-[6px] grid grid-cols-[repeat(24,minmax(0,1fr))] gap-[2px] sm:gap-1"
              >
                <motion.div
                  key="red-zone-bracket"
                  layout
                  layoutId={`${instanceId}-red-zone-bracket`}
                  transition={
                    effectiveDragging || reduced
                      ? { duration: 0.01 }
                      : SPRING_SNAP
                  }
                  style={{
                    gridColumn: `${redSpan.startIdx + 1} / ${redSpan.endIdx + 2}`,
                  }}
                  className={`flex flex-col min-w-0 ${
                    redSpan.startIdx <= 1 &&
                    redSpan.endIdx - redSpan.startIdx <= 2
                      ? "items-start"
                      : redSpan.endIdx >= 22 &&
                          redSpan.endIdx - redSpan.startIdx <= 2
                        ? "items-end"
                        : "items-center"
                  }`}
                >
                  <span
                    className={`block w-full h-2 border-b border-x rounded-b-[2px] ${
                      isStage ? "border-accent" : "border-accent-text"
                    }`}
                  />
                  <motion.span
                    layout="position"
                    className={`mt-1 text-[14px] font-medium leading-none whitespace-nowrap ${
                      isStage ? "text-accent" : "text-accent-text"
                    }`}
                  >
                    zona merah
                  </motion.span>
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </LayoutGroup>
      </div>

      {/* ⑦ Skala jam bertingkat + ⑨ Penanda pil 36px */}
      <BatteryTimeline
        rows={displayedResult.rows}
        wakeHour={wakeHour}
        bedTime={bedTime}
        caffeineCutoff={displayedResult.caffeineCutoff}
        caffeineAtBed={displayedResult.caffeineAtBed}
        screenOffTime={screenOffTime}
        lastCaffeineTime={resolvedCoffeeTime}
        napTime={napTime}
        napMinutes={napMinutes}
        tasks={tasks}
        onStage={isStage}
        heroOnlyCoffee={isHero}
        whatIfActive={isSimulating}
        interactiveCoffee={interactiveCoffee}
        interactiveScreenOff={readOnly ? false : interactiveScreenOff}
        interactiveNap={readOnly ? false : interactiveNap}
        showDragHint={readOnly ? false : showCoffeeDragHint}
        hideMarkers={readOnly}
        onCoffeeChange={onCoffeeChange}
        onScreenOffChange={onScreenOffChange}
        onNapChange={onNapChange}
        onDragStateChange={handleTimelineDrag}
      />

      {/* Anotasi bawah untuk `stage-annotated` */}
      {isAnnotated ? (
        <div className="pt-2 border-t border-stage-line grid grid-cols-1 md:grid-cols-2 gap-2 text-[14px] text-on-stage-2">
          <p>
            <strong className="font-medium text-on-stage">Penanda pil:</strong>{" "}
            seret jam kopi atau HP off langsung di garis waktu untuk melihat perubahan.
          </p>
          <p className="tabular">
            <strong className="font-medium text-on-stage">Sel arsir ({sleepStartIdx >= 0 ? formatHour(displayedResult.rows[sleepStartIdx].clock) : formatHour(bedTime)}):</strong>{" "}
            fase tidur yang mengisi ulang energi.
          </p>
        </div>
      ) : null}

      {/* ⑩ Legenda & ⑪ Ringkasan satu kalimat di atas permukaan yang sama */}
      {!isHero && !hideLegend ? (
        <div
          className={`flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 pt-2 border-t text-[14px] min-w-0 ${
            isStage
              ? "border-stage-line text-on-stage-2"
              : "border-border text-ink-2"
          }`}
        >
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-1 shrink-0">
            {legendItems.map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <span
                  aria-hidden="true"
                  className={`relative inline-flex items-center justify-center w-3 h-3 rounded-[2px] ${
                    isStage
                      ? "border border-stage-line"
                      : "border border-border"
                  } ${item.cls}`}
                >
                  {item.label === "Kehabisan" ? (
                    <span
                      className={`w-[4px] h-[4px] rotate-45 ${
                        isStage ? "bg-on-stage/95" : "bg-on-ink/95"
                      }`}
                    />
                  ) : item.label === "Mulai lelah" ? (
                    <span
                      className={`w-[6px] h-[1.5px] rounded-full ${
                        isStage ? "bg-on-stage-2" : "bg-ink-2"
                      }`}
                    />
                  ) : null}
                </span>
                <span>{item.label}</span>
              </span>
            ))}
            {tasks.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
                <span
                  aria-hidden="true"
                  className={`w-[6px] h-[6px] rounded-[1px] ${
                    isStage ? "bg-on-stage-2" : "bg-ink"
                  }`}
                />
                <span>Tugas</span>
              </span>
            ) : null}
          </div>
          {isFull ? (
            <p
              title={summaryText}
              className={`hidden lg:block text-[14px] truncate min-w-0 ${
                isStage ? "text-on-stage-2" : "text-ink-2"
              }`}
            >
              {summaryText}
            </p>
          ) : null}
          <p className={isFull ? "lg:hidden sr-only" : "sr-only"}>
            {summaryText}
          </p>
        </div>
      ) : !readOnly ? (
        <p className="sr-only">{summaryText}</p>
      ) : null}

      {/* Tabel lengkap 24 jam khusus pembaca layar (DESIGN 7 & FRONTEND 9.1) */}
      {!readOnly ? (
      <table className="sr-only">
        <caption>Rincian baterai energi 24 jam</caption>
        <thead>
          <tr>
            <th>Jam</th>
            <th>Energi</th>
            <th>Zona</th>
          </tr>
        </thead>
        <tbody>
          {displayedResult.rows.map((r) => (
            <tr key={r.h}>
              <td>{formatHour(r.clock)}</td>
              <td>{formatPct(r.energy)}</td>
              <td>{r.phase === "sleep" ? "Tidur" : ZONE_LABEL[r.zone]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      ) : null}
    </div>
  );
}

function miniStageCellBgClass(row: HourRow): string {
  if (row.phase === "sleep") return "bg-stage-tidur";
  switch (row.zone) {
    case "Puncak":
      return "bg-stage-segar";
    case "Stabil":
      return "bg-stage-cukup";
    case "Rendah":
      return "bg-stage-lelah";
    case "Kritis":
      return "bg-accent";
  }
}

/** Mini baterai 24 sel di permukaan terang atau panggung gelap (DESIGN 7). */
export function MiniBattery({
  result,
  compareResult,
  onStage = false,
  className = "",
}: {
  result: EngineResult;
  compareResult?: EngineResult;
  onStage?: boolean;
  className?: string;
}) {
  const shown = compareResult ?? result;
  return (
    <div
      aria-hidden="true"
      className={`inline-flex items-center w-full max-w-[204px] ${className}`.trim()}
    >
      <div
        className={`h-6 flex-1 min-w-0 rounded-[6px] border-[1.5px] p-[2px] flex gap-[1px] ${
          onStage
            ? "bg-stage border-on-stage-2"
            : "bg-surface border-ink"
        }`}
      >
        {shown.rows.map((row, i) => {
          const baseRow = result.rows[i];
          const improved =
            compareResult !== undefined &&
            row.phase === "awake" &&
            baseRow.phase === "awake" &&
            ZONE_RANK[row.zone] > ZONE_RANK[baseRow.zone];
          return (
            <span
              key={row.h}
              className={`flex-1 h-full rounded-[2px] ${
                onStage ? miniStageCellBgClass(row) : lightCellBgClass(row)
              } ${
                improved
                  ? onStage
                    ? "border border-dashed border-on-stage"
                    : "border border-dashed border-ink"
                  : ""
              }`}
            />
          );
        })}
      </div>
      <span
        className={`w-[3px] h-2.5 rounded-r-[2px] shrink-0 ${
          onStage ? "bg-on-stage-2" : "bg-ink"
        }`}
      />
    </div>
  );
}
