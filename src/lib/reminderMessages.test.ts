import { describe, expect, it } from "vitest";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import { simulate } from "@/lib/engine/engine";
import {
  buildBreakfastMessage,
  buildDinnerMessage,
  buildLunchMessage,
  buildNapReminder,
  buildScheduledReminders,
  buildTaskStartMessage,
  findAfternoonDipWindow,
  type ReminderTaskInput,
} from "./reminderMessages";

const BEGADANG = DEFAULT_SCENARIOS[0].payload; // wake 7, bed 0, rendah mulai 14.00
const IDEAL = DEFAULT_SCENARIOS[2].payload; // wake 6, bed 22, selalu Stabil/Puncak sebelum 16.00

describe("reminderMessages.ts", () => {
  it("membaca jendela penurunan siang dari baris engine dan menyusun pesan makan siang (tanpa & dengan tugas berat di jam turun)", () => {
    const simNormal = simulate(BEGADANG);
    const dipNormal = findAfternoonDipWindow(simNormal, "normal");
    expect(dipNormal.start).toBe(13);

    const msgDefault = buildLunchMessage({
      result: simNormal,
      lunchHour: 12,
      tasks: [],
      chronotype: "normal",
    });
    expect(msgDefault).toContain("Makan siang dulu.");
    expect(msgDefault).toContain("Energimu");
    expect(msgDefault).toContain("13.00");
    expect(msgDefault).toContain("12.30");

    // Jika ada tugas berat jatuh di jendela penurunan (13.00–15.59) -> sarankan geser ke pagi
    const tasks: ReminderTaskInput[] = [
      {
        id: "t-skripsi",
        title: "Skripsi",
        mental_load: "heavy",
        scheduled_hour: 14,
        is_completed: false,
        is_deferred: false,
      },
    ];
    const msgConflict = buildLunchMessage({
      result: simNormal,
      lunchHour: 12,
      tasks,
      chronotype: "normal",
    });
    expect(msgConflict).toContain("'Skripsi' jam 14.00 jatuh di jam turun, geser ke pagi?");

    // Chronotype night menggeser penurunan ke 15.00 (dibaca langsung dari baris engine)
    const simNight = simulate({ ...BEGADANG, chronotype: "night" });
    expect(findAfternoonDipWindow(simNight, "night").start).toBe(15);
  });

  it("buildBreakfastMessage menyebut rentang jam puncak dari simulate(), dan buildDinnerMessage cek jarak < 3 jam ke bedTime", () => {
    const simIdeal = simulate(IDEAL);
    const breakfastMsg = buildBreakfastMessage(simIdeal);
    expect(breakfastMsg).toContain("Sarapan dulu.");
    expect(breakfastMsg).toContain("Jam puncakmu");
    expect(breakfastMsg).toContain("siapkan tugas berat.");

    // Jarak >= 3 jam (makan 19.00, tidur 23.00 = 4 jam)
    expect(buildDinnerMessage(19, 23)).toBe(
      "Makan malam sekarang supaya selesai ±3 jam sebelum tidur.",
    );
    // Jarak < 3 jam (makan 20.5 = 20.30, tidur 23.00 = 2,5 jam)
    expect(buildDinnerMessage(20.5, 23)).toBe(
      "Makan malam ringan saja, tidurmu jam 23.00.",
    );
    // Tidur tengah malam (00.00): makan 22.00 = 2 jam -> makan ringan; makan 19.00 = 5 jam -> makan sekarang
    expect(buildDinnerMessage(22, 0)).toBe(
      "Makan malam ringan saja, tidurmu jam 00.00.",
    );
    expect(buildDinnerMessage(19, 0)).toBe(
      "Makan malam sekarang supaya selesai ±3 jam sebelum tidur.",
    );
  });

  it("buildTaskStartMessage menyusun pesan 10 menit sebelum tugas berat dengan energi di jam tugas", () => {
    const sim = simulate(IDEAL);
    const msg = buildTaskStartMessage(sim, {
      title: "Skripsi",
      scheduled_hour: 9,
    });
    expect(msg).not.toBeNull();
    expect(msg).toContain("'Skripsi' mulai 09.00.");
    expect(msg).toContain("pas untuk tugas berat.");
  });

  it("buildNapReminder hanya muncul bila ada zona Rendah/Kritis sebelum 16.00, dan null bila tidak ada", () => {
    const simBegadang = simulate(BEGADANG);
    const nap = buildNapReminder(simBegadang);
    expect(nap).not.toBeNull();
    expect(nap!.lowHour).toBe(14);
    expect(nap!.triggerClock).toBeCloseTo(13.5, 5);
    expect(nap!.message).toBe(
      "Energimu Rendah jam 14.00. Tidur siang 20 menit sebelum itu?",
    );

    // Ritme Ideal tetap Puncak/Stabil sebelum 16.00 -> tidak ada pengingat nap
    const simIdeal = simulate(IDEAL);
    expect(buildNapReminder(simIdeal)).toBeNull();
  });

  it("buildScheduledReminders tidak menjadwalkan jam yang sudah lewat hari ini dan menghitung delay dengan benar", () => {
    const sim = simulate(BEGADANG);
    const tasks: ReminderTaskInput[] = [
      {
        id: "t-pagi",
        title: "Skripsi Pagi",
        mental_load: "heavy",
        scheduled_hour: 9, // pemicu 08.50 (sudah lewat saat jam 11.00)
        is_completed: false,
        is_deferred: false,
      },
      {
        id: "t-siang",
        title: "Presentasi",
        mental_load: "heavy",
        scheduled_hour: 13, // pemicu 12.50 (masih akan datang saat jam 11.00)
        is_completed: false,
        is_deferred: false,
      },
      {
        id: "t-selesai",
        title: "Sudah beres",
        mental_load: "heavy",
        scheduled_hour: 15,
        is_completed: true,
        is_deferred: false,
      },
    ];

    const scheduled = buildScheduledReminders({
      reminders: {
        coffee: true,
        critical: true,
        screenOff: true,
        breakfast: true,
        lunch: true,
        dinner: true,
        taskStart: true,
        nap: true,
      },
      result: sim,
      targets: {
        caffeineCutoff: 19,
        criticalHour: 14,
        screenOffTime: 23.5,
      },
      tasks,
      breakfastHour: 7,
      lunchHour: 12,
      dinnerHour: 19,
      nowClock: 11.0, // jam 11.00 WIB
      wakeHour: 7,
      bedTime: 0,
    });

    const keys = scheduled.map((e) => e.key);
    // Tugas 09.00 (pemicu 08.50), breakfast 07.00, & tugas selesai sudah lewat -> tidak dijadwalkan
    expect(keys).not.toContain("taskStart:t-pagi");
    expect(keys).not.toContain("taskStart:t-selesai");
    expect(keys).not.toContain("breakfast");
    // Yang masih di depan hari ini dijadwalkan
    expect(keys).toContain("lunch");
    expect(keys).toContain("dinner");
    expect(keys).toContain("taskStart:t-siang");
    expect(keys).toContain("nap");
    expect(keys).toContain("coffee");
    expect(keys).toContain("screenOff");

    // Saat jam 15.00, lunch (12.00) dan nap (13.30) sudah lewat -> tidak dijadwalkan
    const afternoon = buildScheduledReminders({
      reminders: {
        coffee: false,
        critical: false,
        screenOff: false,
        breakfast: true,
        lunch: true,
        dinner: false,
        taskStart: true,
        nap: true,
      },
      result: sim,
      targets: {
        caffeineCutoff: null,
        criticalHour: 14,
        screenOffTime: 23.5,
      },
      tasks,
      breakfastHour: 7,
      lunchHour: 12,
      dinnerHour: 19,
      nowClock: 15.0,
      wakeHour: 7,
      bedTime: 0,
    });
    expect(afternoon).toHaveLength(0);
  });
});
