"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { Slider } from "@/components/ui/Slider";
import { TimeInput } from "@/components/ui/TimeInput";
import type { MentalState, ScreenIntensity } from "@/lib/engine/engine";
import { formatNumberId } from "@/lib/format";
import { dailyLogSchema, type DailyLogRecord } from "@/lib/schemas/dailyLog";

interface CheckinSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  log: DailyLogRecord;
  onPreviewChange: (patch: Partial<DailyLogRecord>) => void;
  onSave: (patch: Partial<DailyLogRecord>) => void;
}

export function CheckinSheet({
  open,
  onOpenChange,
  log,
  onPreviewChange,
  onSave,
}: CheckinSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Kondisi hari ini"
      description="Isi jadwal tidur dan layar hari ini. Baterai di belakang ikut berubah langsung."
    >
      {open ? (
        <CheckinForm
          key={log.updated_at}
          log={log}
          onPreviewChange={onPreviewChange}
          onSave={(patch) => {
            onSave(patch);
            onOpenChange(false);
          }}
          onCancel={() => onOpenChange(false)}
        />
      ) : null}
    </Sheet>
  );
}

function CheckinForm({
  log,
  onPreviewChange,
  onSave,
  onCancel,
}: {
  log: DailyLogRecord;
  onPreviewChange: (patch: Partial<DailyLogRecord>) => void;
  onSave: (patch: Partial<DailyLogRecord>) => void;
  onCancel: () => void;
}) {
  const [wakeHour, setWakeHour] = useState(log.wake_hour);
  const [sleepHours, setSleepHours] = useState(log.sleep_hours);
  const [screenHours, setScreenHours] = useState(log.screen_hours);
  const [screenIntensity, setScreenIntensity] = useState<ScreenIntensity>(
    log.screen_intensity,
  );
  const [targetBedtime, setTargetBedtime] = useState(log.target_bedtime);
  const [screenOffTime, setScreenOffTime] = useState(log.screen_off_time);
  const [mentalState, setMentalState] = useState<MentalState>(log.mental_state);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateCandidate = (patch: Partial<DailyLogRecord>) => {
    const candidate = {
      ...log,
      wake_hour: wakeHour,
      sleep_hours: sleepHours,
      screen_hours: screenHours,
      screen_intensity: screenIntensity,
      target_bedtime: targetBedtime,
      screen_off_time: screenOffTime,
      mental_state: mentalState,
      ...patch,
      updated_at: new Date().toISOString(),
    };
    const parsed = dailyLogSchema.safeParse(candidate);
    if (parsed.success) {
      setErrors({});
      return true;
    }
    const nextErrs: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!nextErrs[key]) nextErrs[key] = issue.message;
    }
    setErrors(nextErrs);
    return false;
  };

  const applyField = (patch: Partial<DailyLogRecord>) => {
    onPreviewChange(patch);
    if (Object.keys(errors).length > 0) {
      validateCandidate(patch);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const patch: Partial<DailyLogRecord> = {
      wake_hour: wakeHour,
      sleep_hours: sleepHours,
      screen_hours: screenHours,
      screen_intensity: screenIntensity,
      target_bedtime: targetBedtime,
      screen_off_time: screenOffTime,
      mental_state: mentalState,
    };
    if (!validateCandidate(patch)) return;
    onSave(patch);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TimeInput
          id="ci-wake"
          label="Jam bangun"
          value={wakeHour}
          error={errors.wake_hour}
          onChange={(v) => {
            setWakeHour(v);
            applyField({ wake_hour: v });
          }}
        />
        <TimeInput
          id="ci-bed"
          label="Target jam tidur"
          value={targetBedtime}
          error={errors.target_bedtime}
          onChange={(v) => {
            setTargetBedtime(v);
            applyField({ target_bedtime: v });
          }}
        />
      </div>

      <Slider
        id="ci-sleep"
        label="Durasi tidur semalam"
        valueText={`${formatNumberId(sleepHours)} jam`}
        value={sleepHours}
        min={3}
        max={10}
        step={0.5}
        minLabel="3 jam"
        maxLabel="10 jam"
        onChange={(v) => {
          setSleepHours(v);
          applyField({ sleep_hours: v });
        }}
      />
      {errors.sleep_hours ? (
        <p className="text-[14px] text-accent-text -mt-3" role="alert">
          {errors.sleep_hours}
        </p>
      ) : null}

      <Slider
        id="ci-screen"
        label="Durasi layar hari ini"
        valueText={`${formatNumberId(screenHours)} jam`}
        value={screenHours}
        min={0}
        max={16}
        step={0.5}
        minLabel="0 jam"
        maxLabel="16 jam"
        onChange={(v) => {
          setScreenHours(v);
          applyField({ screen_hours: v });
        }}
      />

      <fieldset className="flex flex-col gap-2">
        <legend className="text-[15px] font-medium text-ink">
          Intensitas layar
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { value: "rendah", label: "Rendah" },
              { value: "sedang", label: "Sedang" },
              { value: "tinggi", label: "Tinggi" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={screenIntensity === opt.value}
              data-text={opt.label}
              onClick={() => {
                setScreenIntensity(opt.value);
                applyField({ screen_intensity: opt.value });
              }}
              className={`tab-stable h-12 rounded-[4px] border text-[15px] cursor-pointer btn-press ${
                screenIntensity === opt.value
                  ? "bg-ink text-on-ink border-ink font-medium"
                  : "bg-surface text-ink border-border font-normal"
              }`}
            >
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <TimeInput
        id="ci-screenoff"
        label="Jam HP off"
        value={screenOffTime}
        error={errors.screen_off_time}
        onChange={(v) => {
          setScreenOffTime(v);
          applyField({ screen_off_time: v });
        }}
      />

      <fieldset className="flex flex-col gap-2">
        <legend className="text-[15px] font-medium text-ink">
          Perasaan hari ini
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { value: "baik", label: "Baik" },
              { value: "biasa", label: "Biasa" },
              { value: "tertekan", label: "Tertekan" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={mentalState === opt.value}
              data-text={opt.label}
              onClick={() => {
                setMentalState(opt.value);
                applyField({ mental_state: opt.value });
              }}
              className={`tab-stable h-12 rounded-[4px] border text-[15px] cursor-pointer btn-press ${
                mentalState === opt.value
                  ? "bg-ink text-on-ink border-ink font-medium"
                  : "bg-surface text-ink border-border font-normal"
              }`}
            >
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
        <Button variant="secondary" onClick={onCancel}>
          Batal
        </Button>
        <Button type="submit" variant="primary">
          Simpan kondisi hari ini
        </Button>
      </div>
    </form>
  );
}
