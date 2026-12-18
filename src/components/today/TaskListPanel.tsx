"use client";

import { Check, ChevronDown, Plus, Trash2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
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
  currentClock?: number | null;
  deferReasons: Record<string, string>;
  scheduleNote: string | null;
  canUndo: boolean;
  scheduleSource: AiSource | null;
  scheduling: boolean;
  rateLimitSeconds: number;
  embedded?: boolean;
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
  currentClock = null,
  deferReasons,
  scheduleNote,
  canUndo,
  scheduleSource,
  scheduling,
  rateLimitSeconds,
  embedded = false,
  onAdd,
  onToggle,
  onDelete,
  onAutoSchedule,
  onUndoSchedule,
}: TaskListPanelProps) {
  const reduced = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [title, setTitle] = useState("");
  const [load, setLoad] = useState<Load>("medium");
  const [hourStr, setHourStr] = useState<string>("");
  const [titleError, setTitleError] = useState<string | null>(null);
  const [justCompletedId, setJustCompletedId] = useState<string | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  const handleToggleTask = (task: TaskRecord) => {
    if (!task.is_completed) {
      setJustCompletedId(task.id);
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      flashTimerRef.current = setTimeout(() => setJustCompletedId(null), 450);
    }
    onToggle(task.id);
  };

  // Urutkan tugas belum selesai dari jam terdekat terhadap jam sekarang
  const nowHour =
    currentClock !== null
      ? Math.floor(((currentClock % 24) + 24) % 24)
      : null;
  const distFromNow = (h: number | null) => {
    if (h === null) return 999;
    if (nowHour === null) return h;
    return (h - nowHour + 24) % 24;
  };

  const incompleteActive = tasks
    .filter((t) => !t.is_deferred && !t.is_completed)
    .sort(
      (a, b) =>
        distFromNow(a.scheduled_hour) - distFromNow(b.scheduled_hour),
    );
  const completedActive = tasks
    .filter((t) => !t.is_deferred && t.is_completed)
    .sort((a, b) => (a.scheduled_hour ?? 99) - (b.scheduled_hour ?? 99));
  const deferredTasks = tasks.filter((t) => t.is_deferred);

  const visibleTasks = incompleteActive.slice(0, 3);
  const hiddenActiveTasks = [...incompleteActive.slice(3), ...completedActive];
  const hasHiddenTasks =
    hiddenActiveTasks.length > 0 || deferredTasks.length > 0;
  const totalTaskCount = tasks.length;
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

  const renderTaskRow = (task: TaskRecord, idx: number) => {
    const heavyInCritical =
      task.mental_load === "heavy" &&
      task.scheduled_hour !== null &&
      criticalHours.has(task.scheduled_hour);

    return (
      <motion.li
        key={task.id}
        layout="position"
        initial={reduced ? false : idx < 3 ? { opacity: 0, y: 4 } : false}
        animate={{ opacity: 1, y: 0 }}
        exit={reduced ? undefined : { opacity: 0, height: 0 }}
        transition={
          reduced
            ? { duration: 0.01 }
            : { duration: 0.18, ease: EASE_OUT }
        }
        className={`min-h-11 py-1.5 px-1 -mx-1 rounded-[4px] flex items-center justify-between gap-2.5 transition-colors duration-300 ${
          justCompletedId === task.id ? "bg-positive-text/10" : ""
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            role="checkbox"
            aria-checked={task.is_completed}
            aria-label={`Tandai ${task.title} ${task.is_completed ? "belum selesai" : "selesai"}`}
            onClick={() => handleToggleTask(task)}
            className={`hit btn-press w-[22px] h-[22px] rounded-[3px] border-[1.5px] border-ink shrink-0 flex items-center justify-center cursor-pointer transition-colors ${
              task.is_completed ? "bg-ink text-on-ink" : "bg-surface"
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
              className={`text-[15px] truncate transition-colors ${
                task.is_completed ? "line-through text-ink-2" : "text-ink"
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

        <div className="flex items-center gap-2.5 shrink-0 tabular">
          <span className="text-[14px] text-ink-2">
            {LOAD_LABEL[task.mental_load]}
          </span>
          <span className="text-[15px] text-ink w-11 text-right">
            {task.scheduled_hour !== null ? formatHour(task.scheduled_hour) : "—"}
          </span>
          <button
            type="button"
            aria-label={`Hapus tugas ${task.title}`}
            title="Hapus tugas"
            onClick={() => onDelete(task.id)}
            className="hit inline-flex items-center justify-center text-ink-2 hover:text-accent-text rounded-[4px] cursor-pointer"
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
  };

  const content = (
    <div id="jadwal" className="flex flex-col gap-2.5 flex-1 justify-between">
      <div className="flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-ink">
              Jadwal hari ini{" "}
              <span className="font-normal text-ink-2">
                {totalTaskCount > 0 ? `${totalTaskCount} tugas` : "rencana"}
              </span>
            </h3>
            {scheduleSource ? <SourceLabel source={scheduleSource} /> : null}
          </div>
          {hasHiddenTasks ? (
            <button
              type="button"
              aria-expanded={showAll}
              onClick={() => setShowAll((v) => !v)}
              className="btn-text-clean text-[14px] font-medium text-ink-2 hover:text-ink cursor-pointer whitespace-nowrap shrink-0"
            >
              {showAll ? "Tutup" : `Lihat semua (${totalTaskCount})`}
            </button>
          ) : null}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {tasks.length === 0 ? (
            <motion.p
              key="tasks-empty"
              initial={reduced ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -4 }}
              transition={
                reduced
                  ? { duration: 0.01 }
                  : { duration: 0.18, ease: EASE_OUT }
              }
              className="text-[15px] text-ink-2"
            >
              Belum ada tugas. Tambahkan supaya jadwalmu bisa disusun.
            </motion.p>
          ) : (
            <motion.div
              key="tasks-list"
              initial={reduced ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -4 }}
              transition={
                reduced
                  ? { duration: 0.01 }
                  : { duration: 0.2, ease: EASE_OUT }
              }
              className="flex flex-col"
            >
              {visibleTasks.length > 0 ? (
                <ul className="divide-y divide-border">
                  <AnimatePresence initial={false}>
                    {visibleTasks.map((task, idx) => renderTaskRow(task, idx))}
                  </AnimatePresence>
                </ul>
              ) : !showAll ? (
                <p className="inline-flex items-center gap-2 text-[15px] text-positive-text font-medium py-1.5">
                  <Check
                    size={16}
                    strokeWidth={2}
                    absoluteStrokeWidth
                    className="shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Semua tugas hari ini beres. Waktunya memberi ruang istirahat.
                  </span>
                </p>
              ) : null}

              <AnimatePresence initial={false}>
                {showAll && hasHiddenTasks ? (
                  <motion.div
                    key="extra-tasks"
                    initial={reduced ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={reduced ? undefined : { opacity: 0, height: 0 }}
                    transition={
                      reduced
                        ? { duration: 0.01 }
                        : { duration: 0.22, ease: EASE_OUT }
                    }
                    className="overflow-hidden"
                  >
                    {hiddenActiveTasks.length > 0 ? (
                      <ul
                        className={`divide-y divide-border ${
                          visibleTasks.length > 0 ? "border-t border-border" : ""
                        }`}
                      >
                        {hiddenActiveTasks.map((task, idx) =>
                          renderTaskRow(task, idx + 3),
                        )}
                      </ul>
                    ) : null}

                    {deferredTasks.length > 0 ? (
                      <div className="pt-3 border-t border-border">
                        <h4 className="text-[15px] font-medium text-ink-2 mb-1.5">
                          Digeser ke besok
                        </h4>
                        <ul className="divide-y divide-border">
                          {deferredTasks.map((task) => (
                            <li
                              key={task.id}
                              className="py-2 flex items-start justify-between gap-3"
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
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {scheduleNote ? (
          <p className="text-[14px] text-ink-2">{scheduleNote}</p>
        ) : null}

        {/* Input tunggal tertutup bawaan (K6) + tombol Atur jadwal otomatis sebaris agar ringkas */}
        <form
          onSubmit={handleSubmit}
          className="pt-2.5 border-t border-border flex flex-col gap-2.5"
        >
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <label htmlFor="new-task-title" className="sr-only">
              Tambah tugas baru
            </label>
            <div className="relative flex-1 min-w-[140px]">
              <Plus
                size={16}
                strokeWidth={1.75}
                absoluteStrokeWidth
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-2"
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
                className="h-11 w-full rounded-[4px] border border-border bg-surface pl-9 pr-3 text-[16px] sm:text-[15px] text-ink transition-colors hover:border-ink-2"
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
                  <Button type="submit" variant="primary" className="!h-11">
                    Simpan
                  </Button>
                </motion.div>
              ) : incompleteCount >= 2 ? (
                <Button
                  key="auto-schedule-inline"
                  variant="secondary"
                  loading={scheduling}
                  loadingText="Menyusun…"
                  disabled={rateLimitSeconds > 0}
                  onClick={onAutoSchedule}
                  className="!h-11 !px-3.5 text-[14px] shrink-0"
                >
                  {rateLimitSeconds > 0
                    ? `Coba lagi (${rateLimitSeconds}d)`
                    : "Atur jadwal otomatis"}
                </Button>
              ) : null}
            </AnimatePresence>
          </div>

          {canUndo ? (
            <div>
              <Button variant="text" onClick={onUndoSchedule}>
                Batalkan susunan
              </Button>
            </div>
          ) : null}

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
                        className="h-11 w-full appearance-none rounded-[4px] border border-border bg-surface pl-3.5 pr-10 text-[16px] sm:text-[15px] text-ink tabular cursor-pointer transition-colors hover:border-ink-2"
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

          {incompleteCount < 2 ? (
            <p className="text-[14px] text-ink-2">
              Tambah dua tugas atau lebih, nanti jadwalnya bisa disusun otomatis.
            </p>
          ) : null}
        </form>
      </div>
    </div>
  );

  if (embedded) return content;
  return <Panel className="flex-1 flex flex-col">{content}</Panel>;
}
