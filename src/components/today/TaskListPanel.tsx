"use client";

import { Check, Plus, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { SourceLabel } from "@/components/ui/SourceLabel";
import type { AiSource } from "@/lib/ai/client";
import type { EngineResult, Load } from "@/lib/engine/engine";
import { formatHour, LOAD_LABEL } from "@/lib/format";
import type { TaskRecord } from "@/lib/schemas/task";

interface TaskListPanelProps {
  date: string;
  tasks: TaskRecord[];
  result: EngineResult;
  deferReasons: Record<string, string>;
  scheduleNote: string | null;
  canUndo: boolean;
  scheduleSource: AiSource | null;
  scheduling: boolean;
  rateLimitSeconds: number;
  onAdd: (input: {
    log_date: string;
    title: string;
    mental_load: Load;
    scheduled_hour: number | null;
  }) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onAutoSchedule: () => void;
  onUndoSchedule: () => void;
}

export function TaskListPanel({
  date,
  tasks,
  result,
  deferReasons,
  scheduleNote,
  canUndo,
  scheduleSource,
  scheduling,
  rateLimitSeconds,
  onAdd,
  onToggle,
  onDelete,
  onAutoSchedule,
  onUndoSchedule,
}: TaskListPanelProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [load, setLoad] = useState<Load>("medium");
  const [hourStr, setHourStr] = useState<string>("");
  const [titleError, setTitleError] = useState<string | null>(null);

  const activeTasks = tasks
    .filter((t) => !t.is_deferred)
    .sort((a, b) => {
      if (a.scheduled_hour === null && b.scheduled_hour === null) return 0;
      if (a.scheduled_hour === null) return 1;
      if (b.scheduled_hour === null) return -1;
      return a.scheduled_hour - b.scheduled_hour;
    });
  const deferredTasks = tasks.filter((t) => t.is_deferred);

  const criticalHours = new Set(
    result.rows
      .filter((r) => r.phase === "awake" && r.zone === "Kritis")
      .map((r) => Math.floor(r.clock)),
  );

  const showForm = formOpen || tasks.length === 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setTitleError("Judul tugas wajib diisi.");
      return;
    }
    if (trimmed.length > 120) {
      setTitleError("Judul tugas maksimal 120 karakter.");
      return;
    }
    const parsedHour = hourStr === "" ? null : Number(hourStr);
    onAdd({
      log_date: date,
      title: trimmed,
      mental_load: load,
      scheduled_hour:
        parsedHour !== null && Number.isInteger(parsedHour) && parsedHour >= 0 && parsedHour <= 23
          ? parsedHour
          : null,
    });
    setTitle("");
    setHourStr("");
    setTitleError(null);
    setFormOpen(false);
  };

  return (
    <Panel
      id="jadwal"
      title="Jadwal hari ini"
      rightSlot={scheduleSource ? <SourceLabel source={scheduleSource} /> : null}
    >
      {tasks.length === 0 ? (
        <p className="text-[15px] text-ink-2 mb-4">
          Belum ada tugas. Tambahkan supaya jadwalmu bisa disusun.
        </p>
      ) : (
        <ul className="divide-y divide-border mb-4">
          {activeTasks.map((task, idx) => {
            const heavyInCritical =
              task.mental_load === "heavy" &&
              task.scheduled_hour !== null &&
              criticalHours.has(task.scheduled_hour);

            return (
              <motion.li
                key={task.id}
                layout="position"
                initial={idx < 6 ? { opacity: 0, y: 6 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.18,
                  delay: idx < 6 ? idx * 0.05 : 0,
                  ease: [0.23, 1, 0.32, 1],
                }}
                className="min-h-14 py-2.5 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={task.is_completed}
                    aria-label={`Tandai ${task.title} ${task.is_completed ? "belum selesai" : "selesai"}`}
                    onClick={() => onToggle(task.id)}
                    className={`hit mt-0.5 w-[22px] h-[22px] rounded-[6px] border-[1.5px] border-ink shrink-0 flex items-center justify-center cursor-pointer ${
                      task.is_completed ? "bg-ink text-on-ink" : "bg-surface"
                    }`}
                  >
                    {task.is_completed ? (
                      <Check className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
                    ) : null}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      title={task.title}
                      className={`text-[15px] clamp-2 ${
                        task.is_completed
                          ? "line-through text-ink-2"
                          : "text-ink"
                      }`}
                    >
                      {task.title}
                    </p>
                    {heavyInCritical ? (
                      <p className="text-[14px] text-accent-text mt-0.5">
                        Jam ini energimu sedang habis.
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 tabular pt-0.5">
                  <span className="text-[14px] text-ink-2">
                    {LOAD_LABEL[task.mental_load]}
                  </span>
                  <span className="text-[15px] text-ink w-12 text-right">
                    {task.scheduled_hour !== null
                      ? formatHour(task.scheduled_hour)
                      : "—"}
                  </span>
                  <button
                    type="button"
                    aria-label={`Hapus tugas ${task.title}`}
                    onClick={() => onDelete(task.id)}
                    className="hit inline-flex items-center justify-center text-ink-2 hover:text-accent-text rounded-[6px] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </motion.li>
            );
          })}
        </ul>
      )}

      {deferredTasks.length > 0 ? (
        <div className="mb-4 pt-3 border-t border-border">
          <h3 className="text-[15px] font-medium text-ink-2 mb-2">
            Digeser ke besok
          </h3>
          <ul className="divide-y divide-border">
            {deferredTasks.map((task) => (
              <li
                key={task.id}
                className="py-2.5 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-[15px] text-ink-2 clamp-2">{task.title}</p>
                  {deferReasons[task.id] ? (
                    <p className="text-[14px] text-ink-2 mt-0.5">
                      {deferReasons[task.id]}
                    </p>
                  ) : null}
                </div>
                <span className="text-[14px] text-ink-2 shrink-0">
                  {LOAD_LABEL[task.mental_load]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {scheduleNote ? (
        <p className="text-[14px] text-ink-2 mb-4">{scheduleNote}</p>
      ) : null}

      {showForm ? (
        <form
          onSubmit={handleSubmit}
          className="mb-4 pt-3 border-t border-border flex flex-col gap-3"
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="new-task-title" className="text-[14px] font-medium text-ink">
              Nama tugas
            </label>
            <input
              id="new-task-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError) setTitleError(null);
              }}
              placeholder="Contoh: Susun laporan praktikum"
              className="h-12 rounded-[10px] border border-border bg-surface px-3 text-[15px] text-ink"
            />
            {titleError ? (
              <p className="text-[14px] text-accent-text" role="alert">
                {titleError}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="new-task-load" className="text-[14px] font-medium text-ink">
                Beban pikiran
              </label>
              <select
                id="new-task-load"
                value={load}
                onChange={(e) => setLoad(e.target.value as Load)}
                className="h-12 rounded-[10px] border border-border bg-surface px-3 text-[15px] text-ink cursor-pointer"
              >
                <option value="light">Ringan</option>
                <option value="medium">Sedang</option>
                <option value="heavy">Berat</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="new-task-hour" className="text-[14px] font-medium text-ink">
                Jam (opsional)
              </label>
              <select
                id="new-task-hour"
                value={hourStr}
                onChange={(e) => setHourStr(e.target.value)}
                className="h-12 rounded-[10px] border border-border bg-surface px-3 text-[15px] text-ink tabular cursor-pointer"
              >
                <option value="">Belum ditentukan</option>
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={String(h)}>
                    {formatHour(h)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            {tasks.length > 0 ? (
              <Button variant="text" onClick={() => setFormOpen(false)}>
                Batal
              </Button>
            ) : null}
            <Button type="submit" variant="secondary">
              Simpan tugas
            </Button>
          </div>
        </form>
      ) : (
        <div className="mb-4">
          <Button variant="text" onClick={() => setFormOpen(true)}>
            <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            Tambah tugas
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button
          variant="primary"
          disabled={tasks.length === 0 || rateLimitSeconds > 0}
          loading={scheduling}
          loadingText="Menyusun jadwal…"
          onClick={onAutoSchedule}
          className="min-w-[205px]"
        >
          {rateLimitSeconds > 0
            ? `Coba lagi (${rateLimitSeconds}d)`
            : "Atur jadwal otomatis"}
        </Button>

        {canUndo ? (
          <Button variant="text" onClick={onUndoSchedule}>
            Batalkan susunan
          </Button>
        ) : null}
      </div>
    </Panel>
  );
}
