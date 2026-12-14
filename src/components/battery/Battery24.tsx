"use client";

import { ArrowDown, ArrowUp, Coffee, Moon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { memo, useCallback, useMemo, useRef, useState } from "react";
import type { EngineResult, HourRow, Zone } from "@/lib/engine/engine";
import {
  formatHour,
  formatMg,
  formatPct,
  summarizeBattery,
  topRowDrains,
  ZONE_LABEL,
} from "@/lib/format";

const ZONE_RANK: Record<Zone, number> = {
  Kritis: 0,
  Rendah: 1,
  Stabil: 2,
  Puncak: 3,
};

function cellBgClass(row: HourRow): string {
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

interface BatteryCellProps {
  row: HourRow;
  compareRow?: HourRow;
  index: number;
  isCurrentHour: boolean;
  isSelected: boolean;
  isDragging: boolean;
  isFocused: boolean;
  animateEntrance: boolean;
  onSelect: (index: number) => void;
  onHover: (index: number | null) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => void;
  buttonRef: (el: HTMLButtonElement | null) => void;
}

const BatteryCell = memo(function BatteryCell({
  row,
  compareRow,
  index,
  isCurrentHour,
  isSelected,
  isDragging,
  isFocused,
  animateEntrance,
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

  const commonClass = `relative flex-1 h-full rounded-[6px] cursor-pointer flex items-center justify-center ${cellBgClass(activeRow)} ${
    isDragging
      ? ""
      : "transition-[background-color] duration-[var(--dur-select)] ease-[var(--ease-out)]"
  } ${
    improved
      ? "border-2 border-dashed border-ink"
      : worsened
        ? "border-2 border-dashed border-accent"
        : ""
  } ${
    isSelected
      ? activeRow.zone === "Kritis" && activeRow.phase === "awake"
        ? "outline-2 outline-accent outline-offset-2 z-10"
        : "outline-2 outline-ink outline-offset-2 z-10"
      : ""
  }`.trim();

  const innerContent = (
    <>
      <span
        aria-hidden="true"
        className="sm:hidden absolute -top-2 -bottom-2 inset-x-0"
      />
      {isCurrentHour ? (
        <span
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-[3px] rounded-t-[6px] bg-ink"
        />
      ) : null}
      {improved ? (
        <ArrowUp
          className={`hidden sm:block w-3.5 h-3.5 ${
            activeRow.zone === "Puncak" ? "text-on-ink" : "text-ink"
          }`}
          strokeWidth={2}
          aria-hidden="true"
        />
      ) : null}
      {worsened ? (
        <ArrowDown
          className="hidden sm:block w-3.5 h-3.5 text-ink"
          strokeWidth={2}
          aria-hidden="true"
        />
      ) : null}
    </>
  );

  if (animateEntrance && !reduced) {
    return (
      <motion.button
        ref={buttonRef}
        type="button"
        tabIndex={isFocused ? 0 : -1}
        aria-label={`Jam ${formatHour(activeRow.clock)}, energi ${Math.round(activeRow.energy)}%, ${zoneText.toLowerCase()}`}
        aria-pressed={isSelected}
        initial={{ opacity: 0, scaleY: 0.7 }}
        animate={{ opacity: 1, scaleY: 1 }}
        transition={{
          duration: 0.18,
          delay: index * 0.02,
          ease: [0.23, 1, 0.32, 1],
        }}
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
    );
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      tabIndex={isFocused ? 0 : -1}
      aria-label={`Jam ${formatHour(activeRow.clock)}, energi ${Math.round(activeRow.energy)}%, ${zoneText.toLowerCase()}`}
      aria-pressed={isSelected}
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
  );
});

export interface Battery24Props {
  result: EngineResult;
  compareResult?: EngineResult | null;
  bedTime: number;
  screenOffTime: number;
  currentClock?: number | null;
  isDragging?: boolean;
  variant?: "full" | "static" | "hero";
  animateEntrance?: boolean;
  onOpenDetail?: () => void;
}

/**
 * Baterai mendatar 24 sel (DESIGN.md 1 & FRONTEND.md 9.1).
 * Mendukung varian full (/hari-ini), hero (landing /), dan static (detail riwayat).
 */
export function Battery24({
  result,
  compareResult,
  bedTime,
  screenOffTime,
  currentClock = null,
  isDragging = false,
  variant = "full",
  animateEntrance = false,
  onOpenDetail,
}: Battery24Props) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const displayedResult = compareResult ?? result;
  const activeIndex = hoverIndex ?? selectedIndex;

  const currentIdx = useMemo(() => {
    if (currentClock === null || variant === "hero") return -1;
    const targetHour = Math.floor(((currentClock % 24) + 24) % 24);
    return displayedResult.rows.findIndex(
      (r) => Math.floor(r.clock) === targetHour,
    );
  }, [currentClock, displayedResult.rows, variant]);

  const indexForClock = useCallback(
    (clock: number): number => {
      const target = Math.floor(((clock % 24) + 24) % 24);
      const found = displayedResult.rows.findIndex(
        (r) => Math.floor(r.clock) === target,
      );
      return found >= 0 ? found : 0;
    },
    [displayedResult.rows],
  );

  const handleSelect = useCallback((idx: number) => {
    setFocusedIndex(idx);
    setSelectedIndex((prev) => (prev === idx ? null : idx));
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
      let next: number | null = null;
      if (e.key === "ArrowRight") next = (idx + 1) % 24;
      else if (e.key === "ArrowLeft") next = (idx + 23) % 24;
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

  const cutoffIdx = indexForClock(displayedResult.caffeineCutoff);
  const screenOffIdx = indexForClock(screenOffTime);
  const bedIdx = indexForClock(bedTime);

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
      ? Math.max(8, Math.min(92, ((activeIndex + 0.5) / 24) * 100))
      : 50;

  const heightCls =
    variant === "hero" ? "h-[80px] sm:h-[112px]" : "h-[72px] sm:h-[96px]";

  return (
    <div className="relative flex flex-col gap-3">
      <div className={`relative ${variant === "hero" ? "pt-2" : "pt-6"} overflow-visible`}>
        {currentIdx >= 0 ? (
          <div
            aria-hidden="true"
            style={{ left: `${((currentIdx + 0.5) / 24) * 100}%` }}
            className="absolute top-0 -translate-x-1/2 text-[14px] font-medium text-ink whitespace-nowrap pointer-events-none"
          >
            Sekarang
          </div>
        ) : null}

        {tooltipRow ? (
          <div
            role="status"
            style={{ left: `${tooltipPercentLeft}%` }}
            className="sm:absolute sm:-top-2 sm:-translate-y-full sm:-translate-x-1/2 sm:w-max sm:max-w-[300px] mb-2 sm:mb-0 z-30 rounded-[10px] bg-surface border border-border shadow-float px-3.5 py-2.5 pointer-events-none"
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
                  Sebelumnya {formatPct(tooltipBaseRow.energy)}.{" "}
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
          </div>
        ) : null}

        <div className="flex items-center overflow-visible">
          <div
            role="group"
            aria-label="Baterai energi 24 jam"
            className={`flex-1 ${heightCls} rounded-[16px] bg-surface border-[2.5px] border-ink p-[6px] sm:p-2 flex gap-[2px] sm:gap-1 overflow-visible`}
          >
            {result.rows.map((row, i) => (
              <BatteryCell
                key={row.h}
                row={row}
                compareRow={compareResult?.rows[i]}
                index={i}
                isCurrentHour={i === currentIdx}
                isSelected={selectedIndex === i}
                isDragging={isDragging}
                isFocused={focusedIndex === i}
                animateEntrance={animateEntrance}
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
            className="w-2 h-8 bg-ink rounded-r-[4px] shrink-0"
          />
        </div>
      </div>

      {/* Label jam di bawah baterai */}
      <div className="grid grid-cols-24 pr-2 text-[14px] text-ink-2 tabular select-none">
        {displayedResult.rows.map((row, i) => {
          const desktopStep = variant === "hero" ? 4 : 3;
          const showDesktop = i % desktopStep === 0;
          const showMobile = i % 6 === 0;
          if (!showDesktop && !showMobile) return <span key={row.h} />;
          return (
            <span
              key={row.h}
              className={`${showMobile ? "inline-block" : "hidden sm:inline-block"} whitespace-nowrap`}
            >
              {formatHour(row.clock)}
            </span>
          );
        })}
      </div>

      {variant !== "hero" ? (
        <>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] text-ink-2 tabular">
            <span className="inline-flex items-center gap-1.5" title={`Sel ke-${cutoffIdx + 1}`}>
              <span aria-hidden="true" className="h-3.5 border-l-[1.5px] border-dashed border-ink" />
              <Coffee className="w-4 h-4 text-ink" strokeWidth={1.75} aria-hidden="true" />
              <span>Batas kopi {formatHour(displayedResult.caffeineCutoff)}</span>
            </span>
            <span className="inline-flex items-center gap-1.5" title={`Sel ke-${screenOffIdx + 1}`}>
              <span aria-hidden="true" className="h-3.5 border-l-[1.5px] border-dashed border-ink" />
              <Moon className="w-4 h-4 text-ink" strokeWidth={1.75} aria-hidden="true" />
              <span>HP off {formatHour(screenOffTime)}</span>
            </span>
            <span className="inline-flex items-center gap-1.5" title={`Sel ke-${bedIdx + 1}`}>
              <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full bg-accent inline-block" />
              <span>Tidur {formatHour(bedTime)}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[14px] text-ink-2 pt-1">
            {(
              [
                { label: "Segar", cls: "bg-cell-segar" },
                { label: "Cukup", cls: "bg-cell-cukup" },
                { label: "Mulai lelah", cls: "bg-cell-lelah" },
                { label: "Kehabisan", cls: "bg-cell-habis" },
                { label: "Tidur", cls: "bg-cell-tidur" },
              ] as const
            ).map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={`w-3 h-3 rounded-[3px] border border-border ${item.cls}`}
                />
                <span>{item.label}</span>
              </span>
            ))}
          </div>

          <div className="flex flex-col gap-1 pt-1">
            <p className="text-[15px] text-ink">{summaryText}</p>
            {variant === "full" ? (
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[15px] text-ink-2 tabular">
                <span>
                  Kesiapan tidur{" "}
                  <strong className="font-medium text-ink">
                    {Math.round(displayedResult.sleepReadiness)}
                  </strong>{" "}
                  dari 100
                </span>
                <span>Sisa kafein tidur {formatMg(displayedResult.caffeineAtBed)}</span>
                {onOpenDetail ? (
                  <button
                    type="button"
                    onClick={onOpenDetail}
                    className="text-[15px] font-medium text-ink link-clean cursor-pointer"
                  >
                    Lihat detail
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </>
      ) : (
        <p className="sr-only">{summaryText}</p>
      )}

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
    </div>
  );
}

/** Mini baterai 24 sel untuk arsip riwayat, pratinjau admin, dan perbandingan landing. */
export function MiniBattery({
  result,
  compareResult,
  className = "",
}: {
  result: EngineResult;
  compareResult?: EngineResult;
  className?: string;
}) {
  const shown = compareResult ?? result;
  return (
    <div aria-hidden="true" className={`inline-flex items-center ${className}`.trim()}>
      <div className="h-6 w-[144px] sm:w-[196px] rounded-[6px] bg-surface border-[1.5px] border-ink p-[2px] flex gap-[1px]">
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
              className={`flex-1 h-full rounded-[2px] ${cellBgClass(row)} ${
                improved ? "border border-dashed border-ink" : ""
              }`}
            />
          );
        })}
      </div>
      <span className="w-[3px] h-2.5 bg-ink rounded-r-[2px]" />
    </div>
  );
}
