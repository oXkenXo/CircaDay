"use client";

import * as Popover from "@radix-ui/react-popover";
import { Minus, PhoneOff, Plus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Slider } from "@/components/ui/Slider";
import { TimeInput } from "@/components/ui/TimeInput";
import { ValueToken } from "@/components/ui/ValueToken";
import { WhyButton } from "@/components/ui/WhyButton";
import {
  DEFAULT_CONSTANTS,
  type EngineConstants,
  type MentalState,
  rel,
  type ScreenIntensity,
} from "@/lib/engine/engine";
import {
  type ActivityKind,
  defaultActivityClock,
  findActivityEntry,
  NAP_DURATION_OPTIONS,
  NAP_INERTIA_NOTE_THRESHOLD_MIN,
  napBoost,
  removeActivityRecovery,
  upsertActivityRecovery,
  WALK_DURATION_OPTIONS,
  walkBoost,
} from "@/lib/activityBoost";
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
  /** Konstanta mesin aktif untuk menghitung batas tidur siang & kuota harian. */
  K?: EngineConstants;
  /** Field yang belum pernah diisi pengguna (dari onboarding) → tampil "belum diisi" (FR-46). */
  unfilledFields?: ("screen" | "screenOff" | "mental")[];
  onPatch: (patch: Partial<DailyLogRecord>) => void;
  onJournalChange: (text: string) => void;
  includeJournalInAi?: boolean;
  sendingJournalToAi?: boolean;
  rateLimitSeconds?: number;
  onSendJournalToAi?: () => void;
  onOpenFullSheet: () => void;
}

type OpenToken =
  | "wake"
  | "sleep"
  | "screen"
  | "screenOff"
  | "mental"
  | "nap"
  | "walk"
  | null;

/**
 * Panel “Kalimat hari ini” (FR-05 & FR-08, FRONTEND.md 8.1 & DESIGN.md 10):
 * menggantikan form panjang dengan satu kalimat isian interaktif; tiap nilai diketuk membuka popover satu kontrol.
 */
export function TodaySentencePanel({
  log,
  showDefaultHint,
  embedded = false,
  K = DEFAULT_CONSTANTS,
  unfilledFields = [],
  onPatch,
  onJournalChange,
  includeJournalInAi = false,
  sendingJournalToAi = false,
  rateLimitSeconds = 0,
  onSendJournalToAi,
  onOpenFullSheet,
}: TodaySentencePanelProps) {
  const reduced = useReducedMotion();
  const [openToken, setOpenToken] = useState<OpenToken>(null);
  const [journalOpen, setJournalOpen] = useState(Boolean(log.journal_text));
  const [napError, setNapError] = useState<string | null>(null);
  const [walkError, setWalkError] = useState<string | null>(null);

  const napEntry = findActivityEntry(log.recovery_entries, "nap");
  const walkEntry = findActivityEntry(log.recovery_entries, "walk");

  // P1-2: Peringatan jeda layar bila HP mati < 1 jam sebelum target tidur (tanpa mengubah rumus)
  const awakeSpanH = rel(log.target_bedtime, log.wake_hour) || 24;
  const screenOffRelH = rel(log.screen_off_time, log.wake_hour) || 24;
  const screenGapMin = Math.round(Math.max(0, awakeSpanH - screenOffRelH) * 60);
  const showScreenGapWarning =
    !unfilledFields.includes("screenOff") && screenGapMin < 60;

  const handleAddActivity = (kind: ActivityKind) => {
    const time = defaultActivityClock(kind, log.wake_hour, log.target_bedtime);
    const minutes = kind === "nap" ? 20 : 15;
    const res = upsertActivityRecovery(log.recovery_entries, {
      kind,
      time,
      minutes,
      wakeHour: log.wake_hour,
      bedTime: log.target_bedtime,
      K,
    });
    if (!res.ok) {
      if (kind === "nap") setNapError(res.error);
      else setWalkError(res.error);
      return;
    }
    if (kind === "nap") setNapError(null);
    else setWalkError(null);
    onPatch({
      recovery_entries: res.entries,
      recovery_count: res.entries.length,
    });
  };

  const handleUpdateActivity = (
    kind: ActivityKind,
    nextTime: number,
    nextMinutes: number,
  ) => {
    const res = upsertActivityRecovery(log.recovery_entries, {
      kind,
      time: nextTime,
      minutes: nextMinutes,
      wakeHour: log.wake_hour,
      bedTime: log.target_bedtime,
      K,
    });
    if (!res.ok) {
      if (kind === "nap") setNapError(res.error);
      else setWalkError(res.error);
      return;
    }
    if (kind === "nap") setNapError(null);
    else setWalkError(null);
    onPatch({
      recovery_entries: res.entries,
      recovery_count: res.entries.length,
    });
  };

  const handleRemoveActivity = (kind: ActivityKind) => {
    const nextEntries = removeActivityRecovery(log.recovery_entries, kind);
    if (kind === "nap") setNapError(null);
    else setWalkError(null);
    setOpenToken(null);
    onPatch({
      recovery_entries: nextEntries,
      recovery_count: nextEntries.length,
    });
  };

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
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-ink inline-flex items-center gap-1.5">
          Kalimat hari ini
          <WhyButton factor="kurang-tidur" label="cara baterai dihitung" />
        </h3>
        <Button variant="text" onClick={onOpenFullSheet} className="text-[14px]">
          Ubah
        </Button>
      </div>

      {/* Satu kalimat isian interaktif (17–19px, line-height 1.85) */}
      <p className="text-[16px] leading-[1.9] text-ink max-w-[64ch]">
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
                  collisionPadding={12}
                  className="z-50 w-[280px] max-w-[calc(100vw-24px)] rounded-[4px] bg-surface border border-border shadow-float p-4 flex flex-col gap-3"
                >
                  <div className="grid grid-cols-4 gap-1.5">
                    {[5.5, 6, 7, 8].map((h) => {
                      const active = log.wake_hour === h;
                      return (
                        <button
                          key={h}
                          type="button"
                          onClick={() => onPatch({ wake_hour: h })}
                          className={`h-9 rounded-full text-[14px] tabular border cursor-pointer transition-colors ${
                            active
                              ? "bg-ink text-on-ink border-ink font-medium"
                              : "bg-bg text-ink-2 border-border hover:border-ink-2 hover:text-ink"
                          }`}
                        >
                          {formatHour(h)}
                        </button>
                      );
                    })}
                  </div>
                  <TimeInput
                    id="tok-wake"
                    label="Jam bangun"
                    value={log.wake_hour}
                    onChange={(v) => onPatch({ wake_hour: v })}
                  />
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
            ,
          </span>{" "}
          tidur{" "}
          <span className="whitespace-nowrap">
            <Popover.Root
              open={openToken === "sleep"}
              onOpenChange={(o) => setOpenToken(o ? "sleep" : null)}
            >
              <Popover.Trigger asChild>
                <ValueToken
                  selected={openToken === "sleep"}
                  className="min-w-[6.8ch] justify-center"
                >
                  {formatNumberId(sleepRounded, sleepRounded % 1 === 0 ? 0 : 1)} jam
                </ValueToken>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  align="start"
                  sideOffset={8}
                  collisionPadding={12}
                  className="z-50 w-[290px] max-w-[calc(100vw-24px)] rounded-[4px] bg-surface border border-border shadow-float p-4 flex flex-col gap-3"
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
                  collisionPadding={12}
                  className="z-50 w-[310px] max-w-[calc(100vw-24px)] rounded-[4px] bg-surface border border-border shadow-float p-4 flex flex-col gap-4"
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
                  collisionPadding={12}
                  className="z-50 w-[260px] max-w-[calc(100vw-24px)] rounded-[4px] bg-surface border border-border shadow-float p-4 flex flex-col gap-3"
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
                  collisionPadding={12}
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
          </span>
          <AnimatePresence initial={false}>
            {napEntry ? (
              <motion.span
                key="sentence-nap"
                layout={reduced ? undefined : "position"}
                initial={reduced ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -4 }}
                transition={
                  reduced ? { duration: 0.01 } : { duration: 0.2, ease: EASE_OUT }
                }
                className="inline"
              >
                ,{" "}
                <Popover.Root
                  open={openToken === "nap"}
                  onOpenChange={(o) => {
                    setOpenToken(o ? "nap" : null);
                    if (!o) setNapError(null);
                  }}
                >
                  <Popover.Trigger asChild>
                    <ValueToken selected={openToken === "nap"} className="hit">
                      tidur siang {napEntry.minutes ?? 20} menit
                    </ValueToken>
                  </Popover.Trigger>
                  <Popover.Portal>
                    <Popover.Content
                      align="start"
                      sideOffset={8}
                      collisionPadding={12}
                      className="z-50 w-[min(340px,calc(100vw-32px))] rounded-[4px] bg-surface border border-border shadow-float p-4 flex flex-col gap-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[15px] font-medium text-ink inline-flex items-center gap-1.5">
                          Tidur siang
                          <WhyButton factor="tidur-siang" label="tidur siang" />
                        </span>
                        <span className="text-[14px] font-medium text-positive-text tabular">
                          +{napEntry.boost}%
                        </span>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <span className="text-[14px] text-ink-2">Durasi</span>
                        <SegmentedControl<number>
                          ariaLabel="Durasi tidur siang"
                          value={napEntry.minutes ?? 20}
                          onChange={(mins) =>
                            handleUpdateActivity("nap", napEntry.time, mins)
                          }
                          options={NAP_DURATION_OPTIONS.map((m) => ({
                            value: m,
                            label: `${m}m`,
                          }))}
                          className="w-full [&>button]:flex-1 [&>button]:px-1.5 [&>button]:text-[14px]"
                        />
                      </div>

                      <AnimatePresence initial={false}>
                        {(napEntry.minutes ?? 20) > NAP_INERTIA_NOTE_THRESHOLD_MIN ? (
                          <motion.p
                            key="nap-inertia-note"
                            initial={reduced ? false : { opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={reduced ? undefined : { opacity: 0, height: 0 }}
                            transition={
                              reduced
                                ? { duration: 0.01 }
                                : { duration: 0.18, ease: EASE_OUT }
                            }
                            className="text-[14px] text-ink-2 leading-[1.5] overflow-hidden"
                          >
                            Lebih dari 30 menit bisa bikin pusing saat bangun; 10–20 menit paling segar.
                          </motion.p>
                        ) : null}
                      </AnimatePresence>

                      <TimeInput
                        id="tok-nap-time"
                        label="Jam tidur siang"
                        value={napEntry.time}
                        onChange={(t) =>
                          handleUpdateActivity("nap", t, napEntry.minutes ?? 20)
                        }
                      />

                      {napError ? (
                        <p
                          role="alert"
                          className="text-[14px] text-accent-text leading-[1.45]"
                        >
                          {napError}
                        </p>
                      ) : null}

                      <p className="text-[14px] text-ink-2 leading-[1.45] tabular">
                        {napEntry.boost < napBoost(napEntry.minutes ?? 20, K)
                          ? `Terjepit sisa kuota harian · ikut batas bonus harian (${K.R_harian_max}%).`
                          : `Ikut batas bonus harian (${K.R_harian_max}%).`}
                      </p>

                      <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                        <Button
                          variant="text"
                          onClick={() => handleRemoveActivity("nap")}
                          className="!text-accent-text !px-0"
                        >
                          Hapus
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => setOpenToken(null)}
                          className="!h-10 !px-4 text-[14px]"
                        >
                          Selesai
                        </Button>
                      </div>
                    </Popover.Content>
                  </Popover.Portal>
                </Popover.Root>{" "}
                jam{" "}
                <ValueToken
                  selected={openToken === "nap"}
                  onClick={() =>
                    setOpenToken((prev) => (prev === "nap" ? null : "nap"))
                  }
                  className="hit"
                >
                  {formatHour(napEntry.time)}
                </ValueToken>
              </motion.span>
            ) : null}
          </AnimatePresence>
          <AnimatePresence initial={false}>
            {walkEntry ? (
              <motion.span
                key="sentence-walk"
                layout={reduced ? undefined : "position"}
                initial={reduced ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -4 }}
                transition={
                  reduced ? { duration: 0.01 } : { duration: 0.2, ease: EASE_OUT }
                }
                className="inline"
              >
                ,{" "}
                <Popover.Root
                  open={openToken === "walk"}
                  onOpenChange={(o) => {
                    setOpenToken(o ? "walk" : null);
                    if (!o) setWalkError(null);
                  }}
                >
                  <Popover.Trigger asChild>
                    <ValueToken selected={openToken === "walk"} className="hit">
                      jalan kaki {walkEntry.minutes ?? 15} menit
                    </ValueToken>
                  </Popover.Trigger>
                  <Popover.Portal>
                    <Popover.Content
                      align="start"
                      sideOffset={8}
                      collisionPadding={12}
                      className="z-50 w-[min(340px,calc(100vw-32px))] rounded-[4px] bg-surface border border-border shadow-float p-4 flex flex-col gap-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[15px] font-medium text-ink">
                          Jalan kaki / olahraga ringan
                        </span>
                        <span className="text-[14px] font-medium text-positive-text tabular">
                          +{walkEntry.boost}%
                        </span>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <span className="text-[14px] text-ink-2">Durasi</span>
                        <SegmentedControl<number>
                          ariaLabel="Durasi jalan kaki"
                          value={walkEntry.minutes ?? 15}
                          onChange={(mins) =>
                            handleUpdateActivity("walk", walkEntry.time, mins)
                          }
                          options={WALK_DURATION_OPTIONS.map((m) => ({
                            value: m,
                            label: `${m}m`,
                          }))}
                          className="w-full [&>button]:flex-1 [&>button]:px-2 [&>button]:text-[14px]"
                        />
                      </div>

                      <TimeInput
                        id="tok-walk-time"
                        label="Jam jalan kaki"
                        value={walkEntry.time}
                        onChange={(t) =>
                          handleUpdateActivity("walk", t, walkEntry.minutes ?? 15)
                        }
                      />

                      {walkError ? (
                        <p
                          role="alert"
                          className="text-[14px] text-accent-text leading-[1.45]"
                        >
                          {walkError}
                        </p>
                      ) : null}

                      <p className="text-[14px] text-ink-2 leading-[1.45] tabular">
                        {walkEntry.boost < walkBoost(walkEntry.minutes ?? 15)
                          ? `Terjepit sisa kuota harian · ikut batas bonus harian (${K.R_harian_max}%).`
                          : `Ikut batas bonus harian (${K.R_harian_max}%).`}
                      </p>

                      <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                        <Button
                          variant="text"
                          onClick={() => handleRemoveActivity("walk")}
                          className="!text-accent-text !px-0"
                        >
                          Hapus
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => setOpenToken(null)}
                          className="!h-10 !px-4 text-[14px]"
                        >
                          Selesai
                        </Button>
                      </div>
                    </Popover.Content>
                  </Popover.Portal>
                </Popover.Root>{" "}
                jam{" "}
                <ValueToken
                  selected={openToken === "walk"}
                  onClick={() =>
                    setOpenToken((prev) => (prev === "walk" ? null : "walk"))
                  }
                  className="hit"
                >
                  {formatHour(walkEntry.time)}
                </ValueToken>
              </motion.span>
            ) : null}
          </AnimatePresence>
          .
        </p>

        {/* Chip opsional kecil (4px, bukan tombol besar) untuk Tidur siang & Jalan kaki */}
        <AnimatePresence initial={false}>
          {!napEntry || !walkEntry ? (
            <motion.div
              key="activity-chips"
              layout={reduced ? undefined : "position"}
              initial={reduced ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={reduced ? undefined : { opacity: 0, height: 0 }}
              transition={
                reduced ? { duration: 0.01 } : { duration: 0.18, ease: EASE_OUT }
              }
              className="flex flex-wrap items-center gap-2"
            >
              <AnimatePresence initial={false}>
                {!napEntry ? (
                  <motion.button
                    key="chip-nap"
                    type="button"
                    layout={reduced ? undefined : "position"}
                    initial={reduced ? false : { opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? undefined : { opacity: 0, scale: 0.94 }}
                    transition={
                      reduced
                        ? { duration: 0.01 }
                        : { duration: 0.16, ease: EASE_OUT }
                    }
                    onClick={() => handleAddActivity("nap")}
                    className="btn-press hit inline-flex items-center min-h-11 px-3 rounded-[4px] border border-dashed border-border bg-surface hover:border-ink-2 hover:bg-band text-[14px] font-medium text-ink-2 hover:text-ink cursor-pointer transition-colors"
                  >
                    + Tidur siang
                  </motion.button>
                ) : null}
                {!walkEntry ? (
                  <motion.button
                    key="chip-walk"
                    type="button"
                    layout={reduced ? undefined : "position"}
                    initial={reduced ? false : { opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? undefined : { opacity: 0, scale: 0.94 }}
                    transition={
                      reduced
                        ? { duration: 0.01 }
                        : { duration: 0.16, ease: EASE_OUT }
                    }
                    onClick={() => handleAddActivity("walk")}
                    className="btn-press hit inline-flex items-center min-h-11 px-3 rounded-[4px] border border-dashed border-border bg-surface hover:border-ink-2 hover:bg-band text-[14px] font-medium text-ink-2 hover:text-ink cursor-pointer transition-colors"
                  >
                    + Jalan kaki
                  </motion.button>
                ) : null}
              </AnimatePresence>
            </motion.div>
          ) : null}
        </AnimatePresence>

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
          {showScreenGapWarning ? (
            <motion.p
              key="screen-gap-warn"
              initial={reduced ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={reduced ? undefined : { opacity: 0, height: 0 }}
              transition={reduced ? { duration: 0.01 } : { duration: 0.2, ease: EASE_OUT }}
              className="flex items-start gap-2 rounded-[4px] border border-border bg-band/70 px-3 py-2 text-[14px] text-ink leading-[1.45] overflow-hidden"
            >
              <PhoneOff
                size={15}
                strokeWidth={1.75}
                absoluteStrokeWidth
                aria-hidden="true"
                className="shrink-0 mt-0.5 text-accent-text"
              />
              <span>
                {screenGapMin <= 0
                  ? "HP mati tepat saat jam tidur. Idealnya 1 jam sebelumnya."
                  : `HP mati ${screenGapMin} menit sebelum tidur. Idealnya 1 jam.`}
              </span>
            </motion.p>
          ) : null}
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

        <button
          type="button"
          aria-expanded={journalOpen}
          onClick={() => setJournalOpen((v) => !v)}
          className="btn-press self-start text-[14px] text-ink-2 hover:text-ink cursor-pointer text-left max-w-full truncate"
        >
          {journalOpen
            ? "Tutup catatan"
            : log.journal_text
              ? `Catatan: ${log.journal_text}`
              : "+ Tambah catatan"}
        </button>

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
                  onKeyDown={(e) => {
                    if (
                      (e.ctrlKey || e.metaKey) &&
                      e.key === "Enter" &&
                      includeJournalInAi &&
                      (log.journal_text ?? "").trim().length > 0 &&
                      !sendingJournalToAi &&
                      rateLimitSeconds === 0 &&
                      onSendJournalToAi
                    ) {
                      e.preventDefault();
                      onSendJournalToAi();
                    }
                  }}
                  placeholder="Tulis singkat hal yang memengaruhi energimu hari ini…"
                  className="w-full rounded-[4px] border border-border bg-surface px-3.5 py-2.5 text-[16px] sm:text-[15px] text-ink resize-none"
                />
                {includeJournalInAi ? (
                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
                    <p className="text-[14px] text-ink-2">
                      Izin aktif — catatan ini ikut dikirim saat meminta saran AI.
                    </p>
                    {onSendJournalToAi ? (
                      <Button
                        variant="secondary"
                        disabled={
                          (log.journal_text ?? "").trim().length === 0 ||
                          sendingJournalToAi ||
                          rateLimitSeconds > 0
                        }
                        onClick={onSendJournalToAi}
                        className="!h-10 !px-3.5 text-[14px] shrink-0"
                      >
                        {rateLimitSeconds > 0
                          ? `Coba lagi (${rateLimitSeconds}d)`
                          : sendingJournalToAi
                            ? "Mengirim…"
                            : "Kirim ke saran AI"}
                      </Button>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-[14px] text-ink-2">
                    Hanya dikirim ke AI jika kamu mengizinkan di{" "}
                    <Link
                      href="/settings#ai-privasi"
                      className="text-ink link-clean"
                    >
                      Pengaturan
                    </Link>
                    .
                  </p>
                )}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
  );

  if (embedded) return content;
  return <Panel>{content}</Panel>;
}
