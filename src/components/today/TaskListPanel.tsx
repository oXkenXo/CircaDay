"use client";

import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SourceLabel } from "@/components/ui/SourceLabel";
import type { AiSource } from "@/lib/ai/client";
import type { EngineResult, Load } from "@/lib/engine/engine";
import { formatHour, LOAD_LABEL } from "@/lib/format";
import { EASE_OUT } from "@/lib/motion";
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

/**
 * Panel “Jadwal hari ini” (FR-07, FR-25, FRONTEND.md 8.1):
 * - Form tertutup secara bawaan (K6): hanya satu input sebaris saat diam; opsi beban & jam muncul halus saat mengetik.
 * - Tanpa tombol utama nonaktif saat diam (K7): “Atur jadwal otomatis” muncul jika >= 2 tugas belum selesai.
 * - M16: path centang tergambar halus saat tugas dicentang.
 */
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
  const reduced = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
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
  const incompleteCount = tasks.filter((t) => !t.is_completed).length;

  const criticalHours = new Set(
    result.rows
      .filter((r) => r.phase === "awake" && r.zone === "Kritis")
      .map((r) => Math.floor(r.clock)),
  );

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
        parsedHour !== null &&
        Number.isInteger(parsedHour) &&
        parsedHour >= 0 &&
        parsedHour <= 23
          ? parsedHour
          : null,
    });
    setTitle("");
    setHourStr("");
    setTitleError(null);
    setExpanded(false);
  };

  return (
    <Panel id="jadwal" motif="dial" className="flex-1 flex flex-col">
      <div className="flex flex-col gap-4 flex-1 justify-between">
        <div className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <span className="mono-slashed text-[14px] text-ink-2">02</span>
              <h2 className="text-section-title text-ink">
                Jadwal hari ini{" "}
                <span className="font-normal text-ink-2">
                  {activeTasks.length > 0 ? `${activeTasks.length} tugas` : "rencana"}
                </span>
              </h2>
            </div>
            {scheduleSource ? <SourceLabel source={scheduleSource} /> : null}
          </div>

          {tasks.length === 0 ? (
            <p className="text-[15px] text-ink-2">
              Belum ada tugas. Tambahkan supaya jadwalmu bisa disusun.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              <AnimatePresence initial={false}>
                {activeTasks.map((task, idx) => {
                  const heavyInCritical =
                    task.mental_load === "heavy" &&
                    task.scheduled_hour !== null &&
                    criticalHours.has(task.scheduled_hour);

                  return (
                    <motion.li
                      key={task.id}
                      layout="position"
                      initial={
                        reduced ? false : idx < 6 ? { opacity: 0, y: 6 } : false
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduced ? undefined : { opacity: 0, height: 0 }}
                      transition={
                        reduced
                          ? { duration: 0.01 }
                          : {
                              duration: 0.18,
                              delay: idx < 6 ? idx * 0.04 : 0,
                              ease: EASE_OUT,
                            }
                      }
                      className="min-h-14 py-2.5 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={task.is_completed}
                          aria-label={`Tandai ${task.title} ${task.is_completed ? "belum selesai" : "selesai"}`}
                          onClick={() => onToggle(task.id)}
                          className={`hit btn-press mt-0.5 w-[22px] h-[22px] rounded-[6px] border-[1.5px] border-ink shrink-0 flex items-center justify-center cursor-pointer transition-colors ${
                            task.is_completed
                              ? "bg-ink text-on-ink"
                              : "bg-surface"
                          }`}
                        >
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 14 14"
                            fill="none"
                            aria-hidden="true"
                          >
                            <motion.path
                              d="M 2.5 7.2 L 5.6 10.3 L 11.5 3.8"
                              stroke="currentColor"
                              strokeWidth="2.1"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              initial={false}
                              animate={{
                                pathLength: task.is_completed ? 1 : 0,
                                opacity: task.is_completed ? 1 : 0,
                              }}
                              transition={
                                reduced
                                  ? { duration: 0.01 }
                                  : { duration: 0.18, ease: EASE_OUT }
                              }
                            />
                          </svg>
                        </button>

                        <div className="min-w-0 flex-1">
                          <p
                            title={task.title}
                            className={`text-[15px] clamp-2 transition-colors ${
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
                          <Trash2
                            size={16}
                            strokeWidth={1.75}
                            absoluteStrokeWidth
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}

          {deferredTasks.length > 0 ? (
            <div className="pt-3 border-t border-border">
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
                      <p className="text-[15px] text-ink-2 clamp-2">
                        {task.title}
                      </p>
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
            <p className="text-[14px] text-ink-2">{scheduleNote}</p>
          ) : null}

          {/* Input tunggal tertutup bawaan (K6): detail beban & jam meluncur halus saat fokus/mengetik */}
          <form
            onSubmit={handleSubmit}
            className="pt-3 border-t border-border flex flex-col gap-3"
          >
            <div className="flex items-center gap-2">
              <label htmlFor="new-task-title" className="sr-only">
                Tambah tugas baru
              </label>
              <div className="relative flex-1 min-w-0">
                <Plus
                  size={16}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-2"
                />
                <input
                  id="new-task-title"
                  type="text"
                  maxLength={120}
                  value={title}
                  onFocus={() => setExpanded(true)}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!expanded) setExpanded(true);
                    if (titleError) setTitleError(null);
                  }}
                  placeholder="Tambah tugas, tekan Enter…"
                  className="h-12 w-full rounded-[12px] border border-border bg-surface pl-10 pr-3.5 text-[15px] text-ink transition-colors hover:border-ink-2"
                />
              </div>
              <AnimatePresence>
                {expanded || title.trim().length > 0 ? (
                  <motion.div
                    key="submit-task-btn"
                    initial={reduced ? false : { opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? undefined : { opacity: 0, scale: 0.94 }}
                    transition={
                      reduced
                        ? { duration: 0.01 }
                        : { duration: 0.16, ease: EASE_OUT }
                    }
                  >
                    <Button type="submit" variant="primary">
                      Simpan
                    </Button>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            {titleError ? (
              <p className="text-[14px] text-accent-text" role="alert">
                {titleError}
              </p>
            ) : null}

            <AnimatePresence initial={false}>
              {expanded || title.trim().length > 0 ? (
                <motion.div
                  key="task-extra-fields"
                  initial={reduced ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={reduced ? undefined : { opacity: 0, height: 0 }}
                  transition={
                    reduced
                      ? { duration: 0.01 }
                      : { duration: 0.2, ease: EASE_OUT }
                  }
                  className="overflow-hidden"
                >
                  <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[14px] font-medium text-ink-2">
                        Beban pikiran
                      </span>
                      <SegmentedControl<Load>
                        ariaLabel="Beban pikiran"
                        value={load}
                        onChange={setLoad}
                        options={[
                          { value: "light", label: "Ringan" },
                          { value: "medium", label: "Sedang" },
                          { value: "heavy", label: "Berat" },
                        ]}
                      />
                    </div>

                    <div className="flex flex-col gap-1.5 min-w-[165px]">
                      <label
                        htmlFor="new-task-hour"
                        className="text-[14px] font-medium text-ink-2"
                      >
                        Jam (opsional)
                      </label>
                      <div className="relative">
                        <select
                          id="new-task-hour"
                          value={hourStr}
                          onChange={(e) => setHourStr(e.target.value)}
                          className="h-11 w-full appearance-none rounded-[10px] border border-border bg-surface pl-3.5 pr-10 text-[15px] text-ink tabular cursor-pointer transition-colors hover:border-ink-2"
                        >
                          <option value="">Belum ditentukan</option>
                          {Array.from({ length: 24 }, (_, h) => (
                            <option key={h} value={h}>
                              {formatHour(h)}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          size={16}
                          strokeWidth={1.75}
                          absoluteStrokeWidth
                          aria-hidden="true"
                          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-2"
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </form>
        </div>

        {/* K7: tombol utama hanya tampil saat syarat terpenuhi (>= 2 tugas belum selesai) */}
        <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
          {incompleteCount >= 2 ? (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                loading={scheduling}
                loadingText="Menyusun jadwal…"
                disabled={rateLimitSeconds > 0}
                onClick={onAutoSchedule}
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
          ) : (
            <p className="text-[14px] text-ink-2">
              Tambah dua tugas atau lebih, nanti jadwalnya bisa disusun otomatis.
            </p>
          )}
        </div>
      </div>
    </Panel>
  );
}
