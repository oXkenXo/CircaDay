"use client";

import * as Popover from "@radix-ui/react-popover";
import { Coffee, CupSoda, Leaf, Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { TimeInput } from "@/components/ui/TimeInput";
import type { CaffeinePlanResult } from "@/lib/caffeinePlan";
import type { CmsCaffeinePreset } from "@/lib/cms/fallback";
import { formatHour, formatMg } from "@/lib/format";

interface CaffeineSectionProps {
  entries: { time: number; mg: number; name?: string }[];
  presets: CmsCaffeinePreset[];
  caffeineAtBed: number;
  caffeineCutoff: number;
  plan?: CaffeinePlanResult;
  onAdd: (entry: { time: number; mg: number; name?: string }) => void;
  onRemove: (index: number) => void;
}

function PresetIcon({ iconName }: { iconName?: string }) {
  switch (iconName) {
    case "cup-soda":
      return <CupSoda className="w-5 h-5 text-ink shrink-0" strokeWidth={1.75} aria-hidden="true" />;
    case "leaf":
      return <Leaf className="w-5 h-5 text-ink shrink-0" strokeWidth={1.75} aria-hidden="true" />;
    default:
      return <Coffee className="w-5 h-5 text-ink shrink-0" strokeWidth={1.75} aria-hidden="true" />;
  }
}

export function CaffeineSection({
  entries,
  presets,
  caffeineAtBed,
  caffeineCutoff,
  plan,
  onAdd,
  onRemove,
}: CaffeineSectionProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"catalog" | "custom">("catalog");
  const [query, setQuery] = useState("");
  const [drinkTime, setDrinkTime] = useState(14);
  const [customName, setCustomName] = useState("Kopi racikan sendiri");
  const [customMg, setCustomMg] = useState(95);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return presets;
    return presets.filter((p) => p.name.toLowerCase().includes(q));
  }, [presets, query]);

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
    <div className="pt-4 mt-4 border-t border-border flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-[16px] font-medium text-ink">Kopi hari ini</h3>
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Trigger asChild>
            <Button variant="text" className="text-[15px]">
              <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              Tambah kopi
            </Button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="end"
              sideOffset={8}
              style={{
                transformOrigin: "var(--radix-popover-content-transform-origin)",
              }}
              className="z-50 w-[min(360px,calc(100vw-32px))] rounded-[16px] bg-surface border border-border shadow-float p-4 flex flex-col gap-4"
            >
              <div className="grid grid-cols-2 gap-1.5 bg-bg p-1 rounded-[10px]">
                <button
                  type="button"
                  aria-pressed={mode === "catalog"}
                  data-text="Katalog"
                  onClick={() => setMode("catalog")}
                  className={`tab-stable h-10 rounded-[8px] text-[14px] cursor-pointer ${
                    mode === "catalog"
                      ? "bg-surface text-ink font-medium border border-border"
                      : "text-ink-2"
                  }`}
                >
                  <span>Katalog</span>
                </button>
                <button
                  type="button"
                  aria-pressed={mode === "custom"}
                  data-text="Isi sendiri"
                  onClick={() => setMode("custom")}
                  className={`tab-stable h-10 rounded-[8px] text-[14px] cursor-pointer ${
                    mode === "custom"
                      ? "bg-surface text-ink font-medium border border-border"
                      : "text-ink-2"
                  }`}
                >
                  <span>Isi sendiri</span>
                </button>
              </div>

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
                    className="grid grid-cols-1 gap-1 max-h-56 overflow-y-auto"
                  >
                    {filtered.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => handleSelectPreset(p)}
                        className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-[10px] text-left hover:bg-bg cursor-pointer border border-transparent hover:border-border"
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
                <form onSubmit={handleCustomSubmit} className="flex flex-col gap-3">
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
        <p className="text-[15px] text-ink-2">Belum ada kopi hari ini.</p>
      ) : (
        <ul className="divide-y divide-border">
          {entries.map((entry, idx) => (
            <li
              key={`${entry.time}-${entry.mg}-${idx}`}
              className="min-h-14 py-2 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Coffee
                  className="w-5 h-5 text-ink shrink-0"
                  strokeWidth={1.75}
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
                  className="hit inline-flex items-center justify-center text-ink-2 hover:text-ink rounded-[6px] cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="text-[14px] text-ink-2 flex flex-wrap gap-x-4 gap-y-1 tabular">
        <span>Sisa kafein saat tidur {formatMg(caffeineAtBed)}</span>
        <span>Batas kopi hari ini {formatHour(caffeineCutoff)}</span>
      </div>

      {plan ? (
        <div className="pt-3 border-t border-border flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[14px] font-medium text-ink">
              Saran waktu & takaran
            </span>
            <span
              className={`text-[14px] tabular ${
                plan.status === "over_sleep_limit" ? "text-accent-text" : "text-ink-2"
              }`}
            >
              {formatMg(plan.consumedMg)} / {formatMg(plan.dailyMaxMg)}
            </span>
          </div>
          <p className="text-[14px] text-ink-2 leading-[1.5] tabular">
            {plan.summary}
          </p>
          {plan.slots.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-0.5">
              {plan.slots.map((slot) => (
                <button
                  key={`${slot.time}-${slot.mg}`}
                  type="button"
                  onClick={() =>
                    onAdd({
                      name: slot.drinkName,
                      mg: slot.mg,
                      time: slot.time,
                    })
                  }
                  className="hit min-h-11 px-3.5 rounded-full border border-border bg-surface hover:border-ink text-[14px] font-medium text-ink tabular inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>{slot.label}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
