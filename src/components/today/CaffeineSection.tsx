"use client";

import * as Popover from "@radix-ui/react-popover";
import { Coffee, CupSoda, Leaf, Plus, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { TimeInput } from "@/components/ui/TimeInput";
import type { CmsCaffeinePreset } from "@/lib/cms/fallback";
import { currentClockWib, formatHour, formatMg } from "@/lib/format";
import { EASE_OUT } from "@/lib/motion";

interface CaffeineSectionProps {
  entries: { time: number; mg: number; name?: string }[];
  presets: CmsCaffeinePreset[];
  caffeineAtBed: number;
  caffeineCutoff: number;
  onAdd: (entry: { time: number; mg: number; name?: string }) => void;
  onRemove: (index: number) => void;
}

function PresetIcon({ iconName }: { iconName?: string }) {
  switch (iconName) {
    case "cup-soda":
      return (
        <CupSoda
          size={18}
          strokeWidth={1.75}
          absoluteStrokeWidth
          className="text-ink shrink-0"
          aria-hidden="true"
        />
      );
    case "leaf":
      return (
        <Leaf
          size={18}
          strokeWidth={1.75}
          absoluteStrokeWidth
          className="text-ink shrink-0"
          aria-hidden="true"
        />
      );
    default:
      return (
        <Coffee
          size={18}
          strokeWidth={1.75}
          absoluteStrokeWidth
          className="text-ink shrink-0"
          aria-hidden="true"
        />
      );
  }
}

function shortQuickLabel(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("kopi susu")) return "Kopi susu";
  if (lower.includes("espresso")) return "Espresso";
  if (lower.includes("kopi hitam")) return "Kopi hitam";
  if (lower.includes("teh")) return "Teh";
  return name.split("(")[0].trim().slice(0, 14);
}

/**
 * Panel “Kopi hari ini” (FR-06, FRONTEND.md 8.1):
 * daftar kafein, 3 tombol Tambah cepat 1 ketukan (di jam sekarang), plus popover katalog & isi sendiri (tanpa ikon Zap).
 */
export function CaffeineSection({
  entries,
  presets,
  caffeineAtBed,
  caffeineCutoff,
  onAdd,
  onRemove,
}: CaffeineSectionProps) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"catalog" | "custom">("catalog");
  const [query, setQuery] = useState("");
  const [drinkTime, setDrinkTime] = useState(14);
  const [customName, setCustomName] = useState("Kopi racikan sendiri");
  const [customMg, setCustomMg] = useState(95);

  const quickPresets = useMemo(() => presets.slice(0, 3), [presets]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return presets;
    return presets.filter((p) => p.name.toLowerCase().includes(q));
  }, [presets, query]);

  const handleQuickAdd = (preset: CmsCaffeinePreset) => {
    const nowDec = Math.round(currentClockWib() * 4) / 4;
    const clampedTime = Math.max(6, Math.min(23, nowDec));
    onAdd({
      name: preset.name,
      mg: preset.caffeine_mg,
      time: clampedTime,
    });
  };

  const handleSelectPreset = (preset: CmsCaffeinePreset) => {
    onAdd({
      name: preset.name,
      mg: preset.caffeine_mg,
      time: drinkTime,
    });
    setOpen(false);
    setQuery("");
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mg = Math.max(1, Math.min(500, Math.round(customMg)));
    onAdd({
      name: customName.trim() || "Minuman berkafein",
      mg,
      time: drinkTime,
    });
    setOpen(false);
  };

  return (
    <Panel id="kopi" motif="wave" className="flex-1 flex flex-col">
      <div className="flex flex-col gap-4 flex-1 justify-between">
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2.5">
              <span className="mono-slashed text-[14px] text-ink-2">04</span>
              <h2 className="text-section-title text-ink">
                Kopi hari ini{" "}
                <span className="font-normal text-ink-2">kafein</span>
              </h2>
            </div>

            <Popover.Root open={open} onOpenChange={setOpen}>
              <Popover.Trigger asChild>
                <Button variant="text" className="text-[15px]">
                  <Plus
                    size={16}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                    aria-hidden="true"
                  />
                  Lainnya
                </Button>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  align="end"
                  sideOffset={8}
                  className="z-50 w-[min(360px,calc(100vw-32px))] rounded-[16px] bg-surface border border-border shadow-float p-4 flex flex-col gap-4"
                >
                  <SegmentedControl<"catalog" | "custom">
                    ariaLabel="Pilih cara tambah minuman"
                    value={mode}
                    onChange={setMode}
                    options={[
                      { value: "catalog", label: "Katalog" },
                      { value: "custom", label: "Isi sendiri" },
                    ]}
                  />

                  <TimeInput
                    id="caf-time"
                    label="Jam minum"
                    value={drinkTime}
                    onChange={setDrinkTime}
                  />

                  {mode === "catalog" ? (
                    <div className="flex flex-col gap-2.5">
                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="caf-search"
                          className="text-[14px] font-medium text-ink"
                        >
                          Cari minuman
                        </label>
                        <input
                          id="caf-search"
                          type="text"
                          role="combobox"
                          aria-expanded="true"
                          aria-controls="caf-listbox"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder="Contoh: kopi susu"
                          className="h-11 rounded-[10px] border border-border bg-surface px-3 text-[15px] text-ink"
                        />
                      </div>
                      <div
                        id="caf-listbox"
                        role="listbox"
                        className="grid grid-cols-1 gap-1 max-h-56 overflow-y-auto scroll-quiet"
                      >
                        {filtered.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            role="option"
                            aria-selected={false}
                            onClick={() => handleSelectPreset(p)}
                            className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-[10px] text-left hover:bg-bg cursor-pointer border border-transparent hover:border-border transition-colors"
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <PresetIcon iconName={p.icon_name} />
                              <span className="text-[15px] text-ink truncate">
                                {p.name}
                              </span>
                            </span>
                            <span className="text-[14px] text-ink-2 tabular shrink-0">
                              {p.caffeine_mg} mg
                            </span>
                          </button>
                        ))}
                        {filtered.length === 0 ? (
                          <p className="text-[14px] text-ink-2 px-2 py-2">
                            Tidak ditemukan. Coba tab “Isi sendiri”.
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleCustomSubmit}
                      className="flex flex-col gap-3"
                    >
                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="caf-custom-name"
                          className="text-[14px] font-medium text-ink"
                        >
                          Nama minuman
                        </label>
                        <input
                          id="caf-custom-name"
                          type="text"
                          maxLength={80}
                          value={customName}
                          onChange={(e) => setCustomName(e.target.value)}
                          className="h-11 rounded-[10px] border border-border bg-surface px-3 text-[15px] text-ink"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="caf-custom-mg"
                          className="text-[14px] font-medium text-ink"
                        >
                          Kadar kafein (mg)
                        </label>
                        <input
                          id="caf-custom-mg"
                          type="number"
                          min={1}
                          max={500}
                          value={customMg}
                          onChange={(e) => setCustomMg(Number(e.target.value))}
                          className="h-11 rounded-[10px] border border-border bg-surface px-3 text-[15px] text-ink tabular"
                        />
                      </div>
                      <Button type="submit" variant="primary" className="w-full">
                        Tambah minuman
                      </Button>
                    </form>
                  )}
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          </div>

          {entries.length === 0 ? (
            <p className="text-[15px] text-ink-2 py-1">
              Belum ada kopi hari ini.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              <AnimatePresence initial={false}>
                {entries.map((entry, idx) => (
                  <motion.li
                    key={`${entry.time}-${entry.mg}-${idx}`}
                    initial={reduced ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? undefined : { opacity: 0, height: 0 }}
                    transition={
                      reduced
                        ? { duration: 0.01 }
                        : { duration: 0.18, ease: EASE_OUT }
                    }
                    className="min-h-14 py-2 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Coffee
                        size={18}
                        strokeWidth={1.75}
                        absoluteStrokeWidth
                        className="text-ink shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-[15px] text-ink truncate">
                        {entry.name || "Minuman berkafein"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 tabular">
                      <span className="text-[14px] text-ink-2 text-right">
                        {formatMg(entry.mg)}
                      </span>
                      <span className="text-[15px] text-ink text-right w-12">
                        {formatHour(entry.time)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Hapus ${entry.name || "kopi"} jam ${formatHour(entry.time)}`}
                        onClick={() => onRemove(idx)}
                        className="hit inline-flex items-center justify-center text-ink-2 hover:text-accent-text rounded-[6px] cursor-pointer"
                      >
                        <X
                          size={16}
                          strokeWidth={1.75}
                          absoluteStrokeWidth
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>

        {/* Tambah cepat 1 ketukan + ringkasan batas kopi */}
        <div className="flex flex-col gap-3 pt-3 border-t border-border">
          <div className="flex flex-col gap-2">
            <span className="text-[14px] text-ink-2">Tambah cepat</span>
            <div className="grid grid-cols-3 gap-2">
              {quickPresets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleQuickAdd(p)}
                  className="hit btn-press h-10 px-2.5 rounded-full border border-border bg-surface hover:border-ink-2 text-[14px] font-medium text-ink inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <Plus
                    size={14}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                    className="shrink-0"
                    aria-hidden="true"
                  />
                  <span className="truncate">{shortQuickLabel(p.name)}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="text-[14px] text-ink-2 tabular pt-1">
            Sisa kafein saat tidur {formatMg(caffeineAtBed)} · Batas kopi{" "}
            {formatHour(caffeineCutoff)}
          </p>
        </div>
      </div>
    </Panel>
  );
}
