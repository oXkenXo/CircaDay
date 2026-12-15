"use client";

import * as Popover from "@radix-ui/react-popover";
import { Minus, Plus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Slider } from "@/components/ui/Slider";
import { TimeInput } from "@/components/ui/TimeInput";
import { ValueToken } from "@/components/ui/ValueToken";
import { WhyButton } from "@/components/ui/WhyButton";
import type { MentalState, ScreenIntensity } from "@/lib/engine/engine";
import {
  formatHour,
  formatNumberId,
  MENTAL_STATE_LABEL,
  SCREEN_INTENSITY_LABEL,
} from "@/lib/format";
import { EASE_OUT } from "@/lib/motion";
import type { DailyLogRecord } from "@/lib/schemas/dailyLog";

interface TodaySentencePanelProps {
  log: DailyLogRecord;
  showDefaultHint: boolean;
  embedded?: boolean;
  /** Field yang belum pernah diisi pengguna (dari onboarding) → tampil "belum diisi" (FR-46). */
  unfilledFields?: ("screen" | "screenOff" | "mental")[];
  onPatch: (patch: Partial<DailyLogRecord>) => void;
  onJournalChange: (text: string) => void;
  onOpenFullSheet: () => void;
}

type OpenToken = "wake" | "sleep" | "screen" | "screenOff" | "mental" | null;

/**
 * Panel “Kalimat hari ini” (FR-05 & FR-08, FRONTEND.md 8.1 & DESIGN.md 10):
 * menggantikan form panjang dengan satu kalimat isian interaktif; tiap nilai diketuk membuka popover satu kontrol.
 */
export function TodaySentencePanel({
  log,
  showDefaultHint,
  embedded = false,
  unfilledFields = [],
  onPatch,
  onJournalChange,
  onOpenFullSheet,
}: TodaySentencePanelProps) {
  const reduced = useReducedMotion();
  const [openToken, setOpenToken] = useState<OpenToken>(null);
  const [journalOpen, setJournalOpen] = useState(Boolean(log.journal_text));

  const sleepRounded = Math.round(log.sleep_hours * 2) / 2;
  const isUnfilled = (f: "screen" | "screenOff" | "mental") =>
    unfilledFields.includes(f);
  const unfilledNote =
    unfilledFields.length > 0
      ? `Belum diisi: ${unfilledFields
          .map((f) =>
            f === "screen"
              ? "durasi layar"
              : f === "screenOff"
                ? "jam HP off"
                : "kondisi pikiran",
          )
          .join(", ")} — mesin memakai nilai netral sampai kamu mengisinya.`
      : null;

  const content = (
    <div id="kalimat-hari-ini" className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">
          Kalimat hari ini
        </h3>

        <div className="flex items-center gap-3">
          <Button
            variant="text"
            onClick={() => setJournalOpen((v) => !v)}
            className="text-[14px]"
          >
            {journalOpen
              ? "Tutup catatan"
              : log.journal_text
                ? "Catatan"
                : "+ Catatan"}
          </Button>
          <Button
            variant="text"
            onClick={onOpenFullSheet}
            className="text-[14px]"
          >
            Ubah semua
          </Button>
        </div>
      </div>

      {/* Satu kalimat isian interaktif (17–19px, line-height 1.85) */}
      <p className="text-[17px] sm:text-[18px] leading-[1.85] text-ink max-w-[64ch]">
          <span className="inline-flex items-center gap-1.5 flex-wrap">Hari ini aku bangun jam{" "}</span>
          <span className="whitespace-nowrap">
            <Popover.Root
              open={openToken === "wake"}
              onOpenChange={(o) => setOpenToken(o ? "wake" : null)}
            >
              <Popover.Trigger asChild>
                <ValueToken selected={openToken === "wake"}>
                  {formatHour(log.wake_hour)}
                </ValueToken>
              </Popover.Trigger>              <Popover.Portal>
                <Popover.Content
                  align="start"
                  sideOffset={8}
                  className="z-50 w-[260px] rounded-[4px] bg-surface border border-border shadow-float p-4 flex flex-col gap-3"
                >
                  <TimeInput
                    id="tok-wake"
                    label="Jam bangun"
                    value={log.wake_hour}
                    onChange={(v) => onPatch({ wake_hour: v })}
                  />
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
            <WhyButton factor="kurang-tidur" label="jam bangun & tidur" />
            ,
          </span>{" "}
          tidur{" "}
          <span className="whitespace-nowrap">
            <Popover.Root
              open={openToken === "sleep"}
              onOpenChange={(o) => setOpenToken(o ? "sleep" : null)}
            >
              <Popover.Trigger asChild>
                <ValueToken selected={openToken === "sleep"}>
                  {formatNumberId(sleepRounded, sleepRounded % 1 === 0 ? 0 : 1)} jam
                </ValueToken>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  align="start"
                  sideOffset={8}
                  className="z-50 w-[290px] rounded-[4px] bg-surface border border-border shadow-float p-4 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[15px] font-medium text-ink">
                      Durasi tidur
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Kurangi setengah jam tidur"
                        title="Kurangi setengah jam tidur"
                        onClick={() =>
                          onPatch({
                            sleep_hours: Math.max(3, Number((sleepRounded - 0.5).toFixed(1))),
                          })
                        }
                        className="hit w-9 h-9 rounded-full border border-border bg-surface hover:border-ink-2 inline-flex items-center justify-center text-ink cursor-pointer"
                      >
                        <Minus size={16} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
                      </button>
                      <span className="text-[15px] font-medium text-ink tabular min-w-[5.5ch] text-center">
                        {formatNumberId(sleepRounded, 1)} jam
                      </span>
                      <button
                        type="button"
                        aria-label="Tambah setengah jam tidur"
                        title="Tambah setengah jam tidur"
                        onClick={() =>
                          onPatch({
                            sleep_hours: Math.min(10, Number((sleepRounded + 0.5).toFixed(1))),
                          })
                        }
                        className="hit w-9 h-9 rounded-full border border-border bg-surface hover:border-ink-2 inline-flex items-center justify-center text-ink cursor-pointer"
                      >
                        <Plus size={16} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <input
                    id="tok-sleep-slider"
                    aria-label="Geser durasi tidur"
                    type="range"
                    min={3}
                    max={10}
                    step={0.5}
                    value={sleepRounded}
                    onChange={(e) => onPatch({ sleep_hours: Number(e.target.value) })}
                    className="w-full h-2 accent-ink cursor-pointer"
                  />
                  <div className="flex items-center justify-between text-[14px] text-ink-2 tabular">
                    <span>3 jam</span>
                    <span>10 jam</span>
                  </div>
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
            ,
          </span>{" "}
          main HP{" "}
          <span className="whitespace-nowrap">
            <Popover.Root
              open={openToken === "screen"}
              onOpenChange={(o) => setOpenToken(o ? "screen" : null)}
            >
              <Popover.Trigger asChild>
                <ValueToken
                  selected={openToken === "screen"}
                  unfilled={isUnfilled("screen")}
                >
                  {isUnfilled("screen")
                    ? "belum diisi"
                    : `${formatNumberId(log.screen_hours, log.screen_hours % 1 === 0 ? 0 : 1)} jam, ${SCREEN_INTENSITY_LABEL[log.screen_intensity].toLowerCase()}`}
                </ValueToken>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  align="start"
                  sideOffset={8}
                  className="z-50 w-[310px] rounded-[4px] bg-surface border border-border shadow-float p-4 flex flex-col gap-4"
                >
                  <Slider
                    id="tok-screen-hours"
                    label="Total durasi layar"
                    value={log.screen_hours}
                    min={0}
                    max={16}
                    step={0.5}
                    valueText={`${formatNumberId(log.screen_hours, 1)} jam`}
                    minLabel="0 jam"
                    maxLabel="16 jam"
                    onChange={(v) => onPatch({ screen_hours: v })}
                  />
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[14px] font-medium text-ink">
                      Intensitas layar
                    </span>
                    <SegmentedControl<ScreenIntensity>
                      ariaLabel="Intensitas layar"
                      value={log.screen_intensity}
                      onChange={(v) => onPatch({ screen_intensity: v })}
                      options={[
                        { value: "rendah", label: "Rendah" },
                        { value: "sedang", label: "Sedang" },
                        { value: "tinggi", label: "Tinggi" },
                      ]}
                    />
                  </div>
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
            <WhyButton factor="layar" label="durasi layar" />
            ,
          </span>{" "}
          HP off jam{" "}
          <span className="whitespace-nowrap">
            <Popover.Root
              open={openToken === "screenOff"}
              onOpenChange={(o) => setOpenToken(o ? "screenOff" : null)}
            >
              <Popover.Trigger asChild>
                <ValueToken
                  selected={openToken === "screenOff"}
                  unfilled={isUnfilled("screenOff")}
                >
                  {isUnfilled("screenOff")
                    ? "belum diisi"
                    : formatHour(log.screen_off_time)}
                </ValueToken>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  align="start"
                  sideOffset={8}
                  className="z-50 w-[260px] rounded-[4px] bg-surface border border-border shadow-float p-4 flex flex-col gap-3"
                >
                  <TimeInput
                    id="tok-screen-off"
                    label="Jam lepas layar (HP off)"
                    value={log.screen_off_time}
                    onChange={(v) => onPatch({ screen_off_time: v })}
                  />
                  <TimeInput
                    id="tok-bed-time"
                    label="Target jam tidur"
                    value={log.target_bedtime}
                    onChange={(v) => onPatch({ target_bedtime: v })}
                  />
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
            <WhyButton factor="ritme" label="ritme tubuh" />
            ,
          </span>{" "}
          dan rasanya{" "}
          <span className="whitespace-nowrap">
            <Popover.Root
              open={openToken === "mental"}
              onOpenChange={(o) => setOpenToken(o ? "mental" : null)}
            >
              <Popover.Trigger asChild>
                <ValueToken
                  selected={openToken === "mental"}
                  unfilled={isUnfilled("mental")}
                >
                  {isUnfilled("mental")
                    ? "belum diisi"
                    : MENTAL_STATE_LABEL[log.mental_state].toLowerCase()}
                </ValueToken>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  align="start"
                  sideOffset={8}
                  className="z-50 w-[min(340px,calc(100vw-32px))] rounded-[4px] bg-surface border border-border shadow-float p-4 flex flex-col gap-2"
                >
                  <span className="text-[14px] font-medium text-ink">
                    Suasana pikiran hari ini
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      ["baik", "biasa", "tertekan"] as MentalState[]
                    ).map((st) => {
                      const active = log.mental_state === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            onPatch({ mental_state: st });
                            setOpenToken(null);
                          }}
                          className={`h-10 px-3 rounded-[4px] text-[14px] font-medium border cursor-pointer transition-colors ${
                            active
                              ? "bg-ink text-on-ink border-ink"
                              : "bg-surface text-ink border-border hover:border-ink-2"
                          }`}
                        >
                          {MENTAL_STATE_LABEL[st]}
                        </button>
                      );
                    })}
                  </div>
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
            .
          </span>
        </p>

        {/* FR-46: field yang belum diisi ditandai + nilai netral dijelaskan */}
        <AnimatePresence initial={false}>
          {unfilledNote ? (
            <motion.p
              key="unfilled-note"
              initial={reduced ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={reduced ? undefined : { opacity: 0, height: 0 }}
              transition={reduced ? { duration: 0.01 } : { duration: 0.2, ease: EASE_OUT }}
              className="text-[14px] text-ink-2 overflow-hidden"
            >
              {unfilledNote}
            </motion.p>
          ) : null}
        </AnimatePresence>

        {/* Baris nilai bawaan (hilang halus setelah satu nilai diubah — FRONTEND 8.1 & 9.2) */}
        <AnimatePresence initial={false}>
          {showDefaultHint ? (
            <motion.p
              key="default-hint"
              initial={reduced ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={reduced ? undefined : { opacity: 0, height: 0 }}
              transition={reduced ? { duration: 0.01 } : { duration: 0.2, ease: EASE_OUT }}
              className="text-[15px] text-ink-2 overflow-hidden"
            >
              Ini masih nilai bawaan. Ketuk angka yang bergaris bawah untuk menyesuaikan.
            </motion.p>
          ) : null}
        </AnimatePresence>

        {/* Micro-journal sebaris (FR-08) dengan AnimatePresence */}
        <AnimatePresence initial={false}>
          {journalOpen ? (
            <motion.div
              key="journal-box"
              initial={reduced ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={reduced ? undefined : { opacity: 0, height: 0 }}
              transition={reduced ? { duration: 0.01 } : { duration: 0.22, ease: EASE_OUT }}
              className="overflow-hidden"
            >
              <div className="pt-4 border-t border-border flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="today-micro-journal"
                    className="text-[15px] font-medium text-ink"
                  >
                    Catatan singkat hari ini
                  </label>
                  <span className="text-[14px] text-ink-2 tabular">
                    {(log.journal_text ?? "").length}/280
                  </span>
                </div>
                <textarea
                  id="today-micro-journal"
                  rows={2}
                  maxLength={280}
                  value={log.journal_text ?? ""}
                  onChange={(e) => onJournalChange(e.target.value)}
                  placeholder="Tulis singkat hal yang memengaruhi energimu hari ini…"
                  className="w-full rounded-[4px] border border-border bg-surface px-3.5 py-2.5 text-[15px] text-ink resize-none"
                />
                <p className="text-[14px] text-ink-2">
                  Hanya dikirim ke AI jika kamu mengizinkan di Pengaturan.
                </p>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
  );

  if (embedded) return content;
  return <Panel>{content}</Panel>;
}
