// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Battery24 } from "@/components/battery/Battery24";
import { AuthClient } from "@/components/auth/AuthClient";
import { Character, type CharacterExpression } from "@/components/battery/Character";
import { CharacterPlayground } from "@/components/battery/CharacterPlayground";
import { HistoryClient } from "@/components/history/HistoryClient";
import { LandingHero } from "@/components/landing/LandingHero";
import {
  mapScrollProgressToBeat,
  OneDayScroll,
} from "@/components/landing/OneDayScroll";
import { AmbientPlayer } from "@/components/recovery/AmbientPlayer";
import { RecoveryClient } from "@/components/recovery/RecoveryClient";
import { AccountPanel } from "@/components/settings/AccountPanel";
import { CompactInstrumentBar } from "@/components/today/CompactInstrumentBar";
import { WorkModeBar, WorkModeTrigger } from "@/components/today/WorkModeBar";
import { ActNowCard } from "@/components/today/ActNowCard";
import { InsightPanel } from "@/components/today/InsightPanel";
import { TaskListPanel } from "@/components/today/TaskListPanel";
import { TodaySentencePanel } from "@/components/today/TodaySentencePanel";
import {
  AccentVector,
  type AccentVectorVariant,
} from "@/components/ui/AccentVector";
import { EnergySplash, type SplashZone } from "@/components/ui/EnergySplash";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { Stage } from "@/components/ui/Stage";
import { ValueToken } from "@/components/ui/ValueToken";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import { generateDemoSeed } from "@/lib/demo/seed";
import { simulate } from "@/lib/engine/engine";
import { todayIsoWib } from "@/lib/format";
import { createDefaultDailyLog, useDayStore } from "@/lib/stores/dayStore";
import { useProfileStore } from "@/lib/stores/profileStore";
import { useStatusStore } from "@/lib/stores/statusStore";
import { useTaskStore } from "@/lib/stores/taskStore";
import { useWorkModeStore } from "@/lib/stores/workModeStore";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
  }),
  usePathname: () => "/settings",
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

beforeEach(() => {
  // matchMedia & ResizeObserver polyfills untuk jsdom
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() { }
      unobserve() { }
      disconnect() { }
    };
  }
});

afterEach(() => {
  cleanup();
  useStatusStore.setState({ user: null, syncStatus: "local", lastSyncedAt: null });
  useProfileStore.setState({ displayName: "" });
  useDayStore.setState({ logs: {}, hasSavedFirstCheckin: false });
  useTaskStore.setState({ tasks: [] });
});

describe("Komponen UI: Battery24 (FRONTEND.md 9.1)", () => {
  it("merender 24 sel interaktif, tabel sr-only, dan mendukung navigasi keyboard panah", () => {
    const preset = DEFAULT_SCENARIOS[0].payload;
    const sim = simulate(preset);

    const { container } = render(
      <Battery24
        result={sim}
        bedTime={preset.bedTime}
        screenOffTime={preset.screenOffTime}
        variant="full"
      />,
    );

    const cells = container.querySelectorAll('[role="group"] button[aria-label]');
    expect(cells.length).toBe(24);
    expect(cells[0].getAttribute("tabindex")).toBe("0");
    expect(cells[1].getAttribute("tabindex")).toBe("-1");

    // Roving tabindex: ArrowRight memindahkan fokus ke sel ke-2 dan clamp di ujung 0..23
    fireEvent.keyDown(cells[0], { key: "ArrowLeft" });
    expect(cells[0].getAttribute("tabindex")).toBe("0");

    fireEvent.keyDown(cells[0], { key: "ArrowRight" });
    expect(cells[1].getAttribute("tabindex")).toBe("0");
    expect(cells[0].getAttribute("tabindex")).toBe("-1");

    // End memindahkan ke sel ke-24 (clamp saat ArrowRight), Home kembali ke sel pertama
    fireEvent.keyDown(cells[1], { key: "End" });
    expect(cells[23].getAttribute("tabindex")).toBe("0");
    fireEvent.keyDown(cells[23], { key: "ArrowRight" });
    expect(cells[23].getAttribute("tabindex")).toBe("0");
    fireEvent.keyDown(cells[23], { key: "Home" });
    expect(cells[0].getAttribute("tabindex")).toBe("0");

    // Tabel aksesibilitas untuk pembaca layar memiliki 24 baris
    const tableRows = container.querySelectorAll("table.sr-only tbody tr");
    expect(tableRows.length).toBe(24);
  });

  it("penanda kopi, HP off, dan tidur siang bisa digeser lewat keyboard (role=slider, K9)", () => {
    const preset = DEFAULT_SCENARIOS[0].payload;
    const sim = simulate(preset);
    const onCoffee = vi.fn();
    const onScreenOff = vi.fn();
    const onNap = vi.fn();

    render(
      <Battery24
        result={sim}
        compareResult={sim}
        bedTime={preset.bedTime}
        screenOffTime={23}
        lastCaffeineTime={16}
        napTime={13}
        napMinutes={15}
        whatIfActive
        variant="full"
        onCoffeeChange={onCoffee}
        onScreenOffChange={onScreenOff}
        onNapChange={onNap}
      />,
    );

    const coffeeSlider = screen.getByRole("slider", {
      name: "Jam kopi terakhir",
    });
    fireEvent.keyDown(coffeeSlider, { key: "ArrowLeft" });
    expect(onCoffee).toHaveBeenCalledWith(15.75);
    fireEvent.keyDown(coffeeSlider, { key: "ArrowLeft", shiftKey: true });
    expect(onCoffee).toHaveBeenCalledWith(15);
    fireEvent.keyDown(coffeeSlider, { key: "PageDown" });
    expect(onCoffee).toHaveBeenCalledWith(15);
    fireEvent.keyDown(coffeeSlider, { key: "Home" });
    expect(onCoffee).toHaveBeenCalledWith(null);

    const screenSlider = screen.getByRole("slider", { name: "Jam HP off" });
    fireEvent.keyDown(screenSlider, { key: "ArrowLeft" });
    expect(onScreenOff).toHaveBeenCalledWith(22.75);
    fireEvent.keyDown(screenSlider, { key: "ArrowLeft", shiftKey: true });
    expect(onScreenOff).toHaveBeenCalledWith(22);

    const napSlider = screen.getByRole("slider", { name: "Durasi tidur siang" });
    fireEvent.keyDown(napSlider, { key: "ArrowRight" });
    expect(onNap).toHaveBeenCalledWith({ time: 13, minutes: 20 });
  });

  it("menggabungkan HP off & tidur di jam sama dan tidak merender Tanpa kopi sebagai penanda (A2)", () => {
    const preset = DEFAULT_SCENARIOS[0].payload;
    const sim = simulate(preset);

    render(
      <Battery24
        result={sim}
        bedTime={0}
        screenOffTime={0}
        lastCaffeineTime={null}
        variant="stage-full"
      />,
    );

    expect(screen.getByText(/HP off & tidur 00\.00/i)).toBeTruthy();
    expect(screen.queryByText(/Tanpa kopi/i)).toBeNull();
  });
});

describe("Komponen UI: AmbientPlayer (A7)", () => {
  it("menampilkan nama manusiawi Dengung hangat + Mulai/Jeda/Lanjut tanpa Hentikan brown", () => {
    render(<AmbientPlayer />);

    expect(screen.getByText("Dengung hangat")).toBeTruthy();
    expect(screen.getByText("brown noise")).toBeTruthy();
    expect(screen.queryByText(/Hentikan brown/i)).toBeNull();

    const startBtn = screen.getByRole("button", { name: "Mulai Dengung hangat" });
    fireEvent.click(startBtn);
    const pauseBtn = screen.getByRole("button", { name: "Jeda Dengung hangat" });
    expect(pauseBtn).toBeTruthy();

    fireEvent.click(pauseBtn);
    expect(
      screen.getByRole("button", { name: "Lanjut Dengung hangat" }),
    ).toBeTruthy();
  });

  it("merender RecoveryClient tanpa vektor pojok dan tanpa nomor indeks 01, lalu memulai Napas kotak dengan Langkah 1 dari 4 (LANGKAH B)", () => {
    const { container } = render(<RecoveryClient />);

    expect(container.querySelector('[data-accent-vector]')).toBeNull();
    expect(screen.getByText(/Pilih sesi/i)).toBeTruthy();
    expect(screen.queryByText("01")).toBeNull();

    // Klik Mulai sesi pada Napas kotak 4-4-4-4 -> modal privasi -> Pakai tanpa mikrofon
    const napasRow = screen.getByText("Napas kotak 4-4-4-4").closest("li")!;
    const startBtn = napasRow.querySelector("button")!;
    fireEvent.click(startBtn);
    fireEvent.click(screen.getByRole("button", { name: "Tanpa sensor · bonus setengah" }));

    expect(screen.getByText("Langkah 1 dari 4")).toBeTruthy();
    expect(screen.getByText("Tarik")).toBeTruthy();
  });
});

describe("Komponen UI: HistoryClient (LANGKAH C)", () => {
  it("keadaan kosong merender tokoh Malu di panggung tanpa splash blob + ajakan Isi hari ini", () => {
    const { container } = render(<HistoryClient />);

    expect(container.querySelector('[data-accent-vector]')).toBeNull();
    expect(container.querySelector('[data-energy-splash]')).toBeNull();
    expect(container.querySelector("clipPath")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Isi hari ini" })).toBeTruthy();
  });

  it("keadaan terisi merender peta 7x24 tanpa tokoh dan tanpa vektor pojok, lalu tooltip saat sel diketuk", () => {
    const seed = generateDemoSeed(todayIsoWib());
    useDayStore.setState({ logs: seed.logs, hasSavedFirstCheckin: true });
    useTaskStore.setState({ tasks: seed.tasks });

    const { container } = render(<HistoryClient />);

    expect(container.querySelector('[data-accent-vector]')).toBeNull();
    // Tidak ada Character (tidak ada clipPath) di keadaan terisi
    expect(container.querySelector("clipPath")).toBeNull();
    const cells = container.querySelectorAll('[data-heatmap-cell="true"]');
    expect(cells.length).toBe(168);

    // Ketuk sel memunculkan tooltip jam & energi
    fireEvent.click(cells[10]);
    expect(screen.getByRole("status")).toBeTruthy();
  });
});

describe("Komponen UI: Character 8 ekspresi & Stage + ValueToken (DESIGN v2)", () => {
  it("merender ID clipPath unik per instance dan seluruh 8 ekspresi DESIGN 8.2", () => {
    const expressions: CharacterExpression[] = [
      "Segar",
      "Cukup",
      "Lelah",
      "Habis",
      "Lega",
      "Kaget",
      "Berpikir",
      "Malu",
    ];
    const { container } = render(
      <Stage ariaLabel="Panggung uji">
        {expressions.map((expr) => (
          <Character key={expr} zone="Puncak" fill={85} size={96} expression={expr} />
        ))}
        <ValueToken selected>07.00</ValueToken>
      </Stage>,
    );
    const clipPaths = container.querySelectorAll("clipPath");
    expect(clipPaths.length).toBe(8);
    expect(new Set(Array.from(clipPaths).map((c) => c.id)).size).toBe(8);
    expect(container.querySelector(".stage-surface")).toBeTruthy();
    expect(screen.getByRole("button", { name: "07.00" }).getAttribute("aria-expanded")).toBe("true");
  });

  it("merender Stage bersudut terpotong (DESIGN 4.7) dan Panel radius tegas 4px tanpa motif", () => {
    const { container } = render(
      <div>
        <Stage ariaLabel="Panggung bentuk tegas" offsetBlock batteryTerminal>
          <p>Isi panggung</p>
        </Stage>
        <Panel title="Panel tegas">
          <p>Isi panel</p>
        </Panel>
      </div>,
    );
    expect(container.querySelector(".stage-chamfer-frame")).toBeTruthy();
    expect(container.querySelector(".stage-terminal")).toBeTruthy();
    expect(container.querySelector(".rounded-\\[4px\\]")).toBeTruthy();
  });

  it("merender seluruh 7 varian AccentVector (DESIGN 4.9) dengan aria-hidden dan pointer-events-none", () => {
    const variants: AccentVectorVariant[] = [
      "sirkadian",
      "skala-jam",
      "orbit",
      "sel-terurai",
      "jejak-bit",
      "gelombang-suara",
      "rasi-wajah",
    ];
    const { container } = render(
      <div>
        {variants.map((v) => (
          <AccentVector key={v} variant={v} />
        ))}
      </div>,
    );
    const nodes = container.querySelectorAll("[data-accent-vector]");
    expect(nodes.length).toBe(7);
    nodes.forEach((n) => {
      expect(n.getAttribute("aria-hidden")).toBe("true");
      expect(n.className).toContain("pointer-events-none");
      expect(n.querySelector("svg")).toBeTruthy();
    });
  });

  it("merender 4 zona EnergySplash (DESIGN 4.9) dengan token CSS tanpa hex, aria-hidden, dan pointer-events-none", () => {
    const zones: SplashZone[] = ["segar", "cukup", "lelah", "habis"];
    const { container } = render(
      <div>
        {zones.map((z, idx) => (
          <EnergySplash key={z} zone={z} seed={idx + 1} />
        ))}
      </div>,
    );
    const nodes = container.querySelectorAll("[data-energy-splash]");
    expect(nodes.length).toBe(4);
    nodes.forEach((n) => {
      expect(n.getAttribute("aria-hidden")).toBe("true");
      expect(n.className).toContain("pointer-events-none");
      const path = n.querySelector("path");
      expect(path).toBeTruthy();
      expect(path?.getAttribute("d")?.startsWith("M ")).toBe(true);
      expect(path?.getAttribute("fill")).toMatch(/^var\(--cell-/);
    });
  });
});

describe("Komponen UI: Button", () => {
  it("menampilkan loadingText dan menonaktifkan klik saat loading", () => {
    const onClick = vi.fn();
    render(
      <Button loading loadingText="Menyimpan…" onClick={onClick}>
        Simpan
      </Button>,
    );

    const btn = screen.getByRole("button", { name: "Menyimpan…" });
    expect(btn.hasAttribute("disabled")).toBe(true);
    expect(btn.getAttribute("aria-busy")).toBe("true");
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Komponen UI: AccountPanel (FRONTEND.md 8.6.1)", () => {
  it("akun juri (demo_admin) tidak merender input nama/sandi sama sekali di DOM", () => {
    useStatusStore.setState({
      user: {
        id: "u-juri",
        email: "juri@circaday.id",
        role: "demo_admin",
        fullName: "Juri CircaDay",
      },
    });

    const { container } = render(<AccountPanel />);

    expect(container.querySelectorAll("input").length).toBe(0);
    expect(
      screen.getByText(/Akun ini dipakai bersama oleh semua juri/i),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Keluar" })).toBeTruthy();
  });

  it("tamu bisa mengisi nama panggilan sebaris dan batal dengan Escape", () => {
    useStatusStore.setState({ user: null });
    useProfileStore.setState({ displayName: "" });

    render(<AccountPanel />);

    // Klik Isi -> muncul input
    fireEvent.click(screen.getByRole("button", { name: "Isi" }));
    const input = screen.getByRole("textbox", {
      name: "Nama panggilan",
    }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Keanu" } });
    fireEvent.submit(input.closest("form")!);

    expect(useProfileStore.getState().displayName).toBe("Keanu");
    expect(screen.getByText("Keanu")).toBeTruthy();

    // Ubah lagi lalu batalkan dengan Escape
    fireEvent.click(screen.getByRole("button", { name: "Ubah" }));
    const input2 = screen.getByRole("textbox", {
      name: "Nama panggilan",
    }) as HTMLInputElement;
    fireEvent.change(input2, { target: { value: "Nama Lain" } });
    fireEvent.keyDown(input2, { key: "Escape" });

    expect(useProfileStore.getState().displayName).toBe("Keanu");
    expect(screen.getByText("Keanu")).toBeTruthy();
  });
});

describe("Komponen UI: LandingHero (FRONTEND.md 8.0)", () => {
  it("menampilkan baterai hidup 24 sel dan langsung memperbarui angka saat klik Tanpa kopi", () => {
    const { container } = render(<LandingHero />);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
      "Atur jadwal kuliah dan kerjamu",
    );
    expect(screen.getByText("Coba geser")).toBeTruthy();
    expect(container.querySelectorAll('[role="group"] button[aria-label]').length).toBe(
      24,
    );

    const noCoffeeBtn = screen.getByRole("button", { name: "Tanpa kopi" });
    fireEvent.click(noCoffeeBtn);

    // Label "Coba geser" hilang setelah interaksi pertama
    expect(screen.queryByText("Coba geser")).toBeNull();
    expect(noCoffeeBtn.getAttribute("aria-pressed")).toBe("true");
  });
});

describe("Komponen UI: Mode kerja FR-49 (WorkModeTrigger & WorkModeBar)", () => {
  it("melewati modal privasi lalu menampilkan pita bawah dengan jeda & hentikan", () => {
    useWorkModeStore.setState({
      running: false,
      intervalMin: 25,
      setupOpen: false,
    });

    render(
      <div>
        <WorkModeTrigger />
        <WorkModeBar />
      </div>,
    );

    // Pemicu awal ada & pita belum muncul
    const startBtn = screen.getByRole("button", { name: "Mulai" });
    expect(screen.queryByRole("region", { name: "Mode kerja" })).toBeNull();

    // Klik Mulai → tampil modal privasi FR-12 terlebih dahulu
    fireEvent.click(startBtn);
    expect(screen.getByText("Izin kamera")).toBeTruthy();

    // Izinkan → lanjut ke pengaturan sesi 25/50 menit & interval 15/25 menit
    fireEvent.click(screen.getByRole("button", { name: "Izinkan kamera" }));
    expect(screen.getByText("Atur Mode kerja")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Mulai sesi" })).toBeTruthy();

    // Mulai sesi → pita menempel di bawah layar + offset toast disetel
    fireEvent.click(screen.getByRole("button", { name: "Mulai sesi" }));
    const bar = screen.getByRole("region", { name: "Mode kerja" });
    expect(bar.className).toContain("bottom-0");
    expect(
      document.documentElement.style.getPropertyValue("--workmode-offset"),
    ).toBe("56px");

    // Jeda & lanjutkan
    fireEvent.click(screen.getByRole("button", { name: "Jeda Mode kerja" }));
    expect(bar.textContent).toContain("Dijeda");
    fireEvent.click(
      screen.getByRole("button", { name: "Lanjutkan Mode kerja" }),
    );
    expect(bar.textContent).not.toContain("Dijeda");

    // Hentikan → pita hilang & offset dibersihkan
    fireEvent.click(
      screen.getByRole("button", { name: "Hentikan Mode kerja" }),
    );
    expect(screen.queryByRole("region", { name: "Mode kerja" })).toBeNull();
    expect(
      document.documentElement.style.getPropertyValue("--workmode-offset"),
    ).toBe("");
  });
});

describe("Komponen UI: CharacterPlayground (Kenalan dengan tokohmu)", () => {
  it("mengurutkan ekspresi rendah ke tinggi dan menyinkronkan slider 0-100% dengan kartu & wajah tokoh", () => {
    render(<CharacterPlayground />);

    const energyGroup = screen.getByRole("group", {
      name: "Ekspresi berdasarkan level energi",
    });
    const energyBtns = Array.from(energyGroup.querySelectorAll("button"));
    expect(energyBtns.map((b) => b.textContent)).toEqual([
      "Habis0–19%",
      "Lelah20–44%",
      "Cukup45–69%",
      "Segar70–100%",
    ]);

    const slider = screen.getByRole("slider", { name: "Geser energi tokoh" });
    fireEvent.change(slider, { target: { value: "10" } });
    expect(energyBtns[0].getAttribute("aria-pressed")).toBe("true");
    expect(slider.getAttribute("aria-valuetext")).toContain("Habis");

    fireEvent.change(slider, { target: { value: "30" } });
    expect(energyBtns[1].getAttribute("aria-pressed")).toBe("true");
    expect(slider.getAttribute("aria-valuetext")).toContain("Lelah");

    fireEvent.change(slider, { target: { value: "55" } });
    expect(energyBtns[2].getAttribute("aria-pressed")).toBe("true");
    expect(slider.getAttribute("aria-valuetext")).toContain("Cukup");

    fireEvent.change(slider, { target: { value: "85" } });
    expect(energyBtns[3].getAttribute("aria-pressed")).toBe("true");
    expect(slider.getAttribute("aria-valuetext")).toContain("Segar");

    // Klik ekspresi momen khusus (Malu) langsung aktif tanpa tertimpa tempExpr
    const momentGroup = screen.getByRole("group", {
      name: "Ekspresi reaksi momen khusus",
    });
    const momentBtns = Array.from(momentGroup.querySelectorAll("button"));
    expect(momentBtns.map((b) => b.textContent)).toEqual([
      "KagetTurun tajam",
      "MaluKosong",
      "BerpikirTunggu AI",
      "LegaSaat membaik",
    ]);
    fireEvent.click(momentBtns[1]);
    expect(momentBtns[1].getAttribute("aria-pressed")).toBe("true");
    expect(slider.getAttribute("aria-valuetext")).toContain("Malu");
  });
});

describe("Komponen UI: Penanda Sekarang/Tidur, kurung zona merah, & CompactInstrumentBar", () => {
  it("Battery24 stage-full menampilkan penanda Sekarang, Tidur, dan kurung zona merah bila ada sel Kehabisan", () => {
    const begadangSim = simulate(DEFAULT_SCENARIOS[0].payload);

    render(
      <Battery24
        result={begadangSim}
        bedTime={0}
        screenOffTime={23.5}
        currentClock={14}
        variant="stage-full"
      />,
    );

    expect(screen.getByText(/Sekarang 14\.00/i)).toBeTruthy();
    expect(screen.getAllByText(/Tidur/i).length).toBeGreaterThan(0);
    expect(screen.getByText("zona merah")).toBeTruthy();
  });

  it("Battery24 stage-full menyembunyikan kurung zona merah bila tidak ada jam Kehabisan", () => {
    const healthySim = simulate({
      wakeHour: 6,
      bedTime: 22,
      sleepHours: 8,
      targetSleepHours: 8,
      chronotype: "normal",
      caffeineSensitivity: "normal",
      mentalState: "baik",
      screenHours: 2,
      screenIntensity: "rendah",
      screenOffTime: 21,
      caffeine: [{ time: 8, mg: 95 }],
      tasks: [],
      recovery: [{ time: 13, boost: 12 }],
      noise: null,
      fatigue: null,
    });

    render(
      <Battery24
        result={healthySim}
        bedTime={22}
        screenOffTime={21}
        currentClock={11}
        variant="stage-full"
      />,
    );

    expect(screen.queryByText("zona merah")).toBeNull();
  });

  it("Battery24 stage-full menjepit label Sekarang (07.00) dan Tidur (02.00) tetap di dalam lebar baterai", () => {
    const lateSim = simulate({
      ...DEFAULT_SCENARIOS[0].payload,
      wakeHour: 7,
      bedTime: 2,
      screenOffTime: 1.5,
    });

    const { container } = render(
      <Battery24
        result={lateSim}
        bedTime={2}
        screenOffTime={1.5}
        currentClock={7.0}
        variant="stage-full"
      />,
    );

    const nowLabel = container.querySelector('[data-marker-label="now"]') as HTMLElement;
    const nowStem = container.querySelector('[data-marker-stem="now"]') as HTMLElement;
    const bedLabel = container.querySelector('[data-marker-label="bed"]') as HTMLElement;
    const bedStem = container.querySelector('[data-marker-stem="bed"]') as HTMLElement;

    expect(nowLabel).toBeTruthy();
    expect(nowStem).toBeTruthy();
    expect(bedLabel).toBeTruthy();
    expect(bedStem).toBeTruthy();

    // Garis penunjuk tetap tepat di pusat sel 0 (2.08%) dan sel 19 (81.25%),
    // sedangkan label dijepit di dalam lebar baterai [0%, 100%] dan tidak saling bertumpuk
    expect(nowStem.style.left).toContain("2.08");
    const nowLeftPct = parseFloat(nowLabel.style.left);
    expect(nowLeftPct).toBeGreaterThanOrEqual(0);
    expect(nowLeftPct).toBeLessThanOrEqual(10);
    expect(bedStem.style.left).toContain("81.25");
    const bedLeftPct = parseFloat(bedLabel.style.left);
    expect(bedLeftPct).toBeGreaterThan(nowLeftPct + 20);
    expect(bedLeftPct).toBeLessThan(100);
  });

  it("Battery24 mencegah label Sekarang (tepi kanan) dan Tidur bertumpuk di layar sempit", () => {
    const begadangSim = simulate(DEFAULT_SCENARIOS[0].payload);
    const { container } = render(
      <Battery24
        result={begadangSim}
        bedTime={0}
        screenOffTime={23.5}
        currentClock={6.78}
        variant="stage-full"
      />,
    );

    const nowLabel = container.querySelector('[data-marker-label="now"]') as HTMLElement;
    const bedLabel = container.querySelector('[data-marker-label="bed"]') as HTMLElement;
    expect(nowLabel).toBeTruthy();
    expect(bedLabel).toBeTruthy();

    // Label Sekarang (kanan) harus berada di kanan Tidur atau dinaikkan ke tingkat vertikal atas
    const nowLeftPct = parseFloat(nowLabel.style.left);
    const bedLeftPct = parseFloat(bedLabel.style.left);
    const elevated = nowLabel.className.includes("bottom-[38px]");
    expect(elevated || nowLeftPct > bedLeftPct + 12).toBe(true);
  });

  it("CompactInstrumentBar menampilkan label Sekarang dan Saat tidur beserta aria-label berwaktu", () => {
    const begadangSim = simulate(DEFAULT_SCENARIOS[0].payload);

    render(
      <CompactInstrumentBar
        visible
        result={begadangSim}
        bedZone="Kritis"
        nowPct={46}
        nowZone="Stabil"
        whatIfActive={false}
        onToggleWhatIf={vi.fn()}
        onScrollToStage={vi.fn()}
      />,
    );

    expect(screen.getByText("Sekarang")).toBeTruthy();
    expect(screen.getByText("Saat tidur")).toBeTruthy();
    expect(screen.getByText(/46/)).toBeTruthy();
    expect(screen.getByText(/Kehabisan/)).toBeTruthy();
    expect(
      screen.getByRole("region", {
        name: /sekarang 46%, saat tidur 4% Kehabisan/i,
      }),
    ).toBeTruthy();
  });
});

describe("Komponen UI: Zona Lakukan ini ringkas (ActNowCard, InsightPanel, TaskListPanel)", () => {
  it("ActNowCard merender 1 baris per langkah dengan efek pendek positif berwarna segar", () => {
    render(
      <ActNowCard
        caffeineCutoffLabel="19.00"
        actions={[
          {
            key: "a1",
            kind: "recovery",
            label: "Sesi pemulihan 30 detik",
            effectPreview: "+6–10%",
            meta: "0/20%",
            href: "/recovery",
          },
        ]}
      />,
    );
    expect(screen.getByText("Sesi pemulihan 30 detik")).toBeTruthy();
    const effect = screen.getByText("+6–10%");
    expect(effect.className).toContain("text-positive-text");
    expect(screen.getByText("0/20%")).toBeTruthy();
  });

  it("InsightPanel bawaan hanya menampilkan judul + Selengkapnya, lalu membuka isi & tombol aksi", () => {
    const onAction = vi.fn();
    render(
      <InsightPanel
        insight={{
          headline: "Geser kopi lebih awal",
          recommendation: "Minum terakhir jam 13.00 membantu tidur lebih nyenyak.",
          suggestedAction: "caffeine_cutoff",
        }}
        source="fallback"
        loading={false}
        rateLimitSeconds={0}
        embedded
        onAction={onAction}
        onRefresh={vi.fn()}
      />,
    );

    expect(screen.getByText("Geser kopi lebih awal")).toBeTruthy();
    expect(screen.queryByText(/tidur lebih nyenyak/i)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Selengkapnya" }));
    expect(screen.getByText(/tidur lebih nyenyak/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Perbarui saran" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(screen.queryByText(/tidur lebih nyenyak/i)).toBeNull();
  });

  it("TaskListPanel bawaan tampil 3 tugas belum selesai terdekat dan melipat sisanya di Lihat semua", async () => {
    const sim = simulate(DEFAULT_SCENARIOS[0].payload);
    const sampleTasks = [
      { id: "1", log_date: "2026-12-17", title: "Tugas 09", mental_load: "heavy" as const, scheduled_hour: 9, is_completed: false, is_deferred: false, updated_at: "2026-12-17T00:00:00Z" },
      { id: "2", log_date: "2026-12-17", title: "Tugas selesai", mental_load: "medium" as const, scheduled_hour: 10, is_completed: true, is_deferred: false, updated_at: "2026-12-17T00:00:00Z" },
      { id: "3", log_date: "2026-12-17", title: "Tugas 13", mental_load: "heavy" as const, scheduled_hour: 13, is_completed: false, is_deferred: false, updated_at: "2026-12-17T00:00:00Z" },
      { id: "4", log_date: "2026-12-17", title: "Tugas 15", mental_load: "medium" as const, scheduled_hour: 15, is_completed: false, is_deferred: false, updated_at: "2026-12-17T00:00:00Z" },
      { id: "5", log_date: "2026-12-17", title: "Tugas 19", mental_load: "light" as const, scheduled_hour: 19, is_completed: false, is_deferred: false, updated_at: "2026-12-17T00:00:00Z" },
    ];

    render(
      <TaskListPanel
        date="2026-12-17"
        tasks={sampleTasks}
        result={sim}
        currentClock={11}
        deferReasons={{}}
        scheduleNote={null}
        canUndo={false}
        scheduleSource={null}
        scheduling={false}
        rateLimitSeconds={0}
        embedded
        onAdd={vi.fn()}
        onToggle={vi.fn()}
        onDelete={vi.fn()}
        onAutoSchedule={vi.fn()}
        onUndoSchedule={vi.fn()}
      />,
    );

    // 3 tugas terdekat dari jam 11.00 = 13, 15, 19; tugas 09 & selesai terlipat
    expect(screen.getByText("Tugas 13")).toBeTruthy();
    expect(screen.getByText("Tugas 15")).toBeTruthy();
    expect(screen.getByText("Tugas 19")).toBeTruthy();
    expect(screen.queryByText("Tugas selesai")).toBeNull();
    expect(screen.queryByText("Tugas 09")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Lihat semua (5)" }));
    expect(screen.getByText("Tugas selesai")).toBeTruthy();
    expect(screen.getByText("Tugas 09")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(
      screen.getByRole("button", { name: "Lihat semua (5)" }).getAttribute("aria-expanded"),
    ).toBe("false");
    await waitFor(() => {
      expect(screen.queryByText("Tugas selesai")).toBeNull();
    });
  });
});

describe("Komponen UI: Scrollytelling OneDayScroll (Satu hari, satu scroll)", () => {
  it("memetakan progres scroll 0..1 ke 5 langkah (06.00 → 23.00) dengan 22.00 dan 23.00 masing-masing mendapat porsi langkah penuh", () => {
    expect(mapScrollProgressToBeat(0)).toEqual({ stepIdx: 0, hourIdx: 0 });
    expect(mapScrollProgressToBeat(0.21)).toEqual({ stepIdx: 1, hourIdx: 3 });
    expect(mapScrollProgressToBeat(0.41)).toEqual({ stepIdx: 2, hourIdx: 8 });
    expect(mapScrollProgressToBeat(0.7)).toEqual({ stepIdx: 3, hourIdx: 16 });
    expect(mapScrollProgressToBeat(0.95)).toEqual({ stepIdx: 4, hourIdx: 17 });
    expect(mapScrollProgressToBeat(1)).toEqual({ stepIdx: 4, hourIdx: 17 });
  });

  it("merender daftar statis 5 langkah saat prefers-reduced-motion tanpa lintasan sticky 400svh", () => {
    render(<OneDayScroll />);
    expect(screen.getByRole("heading", { name: /Satu hari,\s*satu scroll/i })).toBeTruthy();
    expect(screen.getByText("Tidur 6 jam, baterai mulai dari sini.")).toBeTruthy();
    expect(screen.getByText("Kafein menutup rasa kantuk, bukan mengisi ulang.")).toBeTruthy();
    expect(screen.getByText("Penurunan sirkadian siang, semua orang kena.")).toBeTruthy();
    expect(screen.getByText("Cahaya layar menunda rasa kantuk.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Coba harimu sendiri" })).toBeTruthy();
    expect(document.querySelector('[data-scrollytelling="one-day"]')).toBeNull();
  });
});

describe("Komponen UI: Catatan AI di TodaySentencePanel", () => {
  it("menampilkan tombol Kirim ke saran AI saat izin aktif dan tautan Pengaturan saat nonaktif", () => {
    const onSend = vi.fn();
    const baseLog = createDefaultDailyLog("2026-12-17");

    // Saat izin nonaktif: tidak ada tombol kirim, ada tautan Pengaturan
    const { rerender } = render(
      <TodaySentencePanel
        log={{ ...baseLog, journal_text: "Kepala agak berat habis rapat." }}
        showDefaultHint={false}
        embedded
        onPatch={vi.fn()}
        onJournalChange={vi.fn()}
        includeJournalInAi={false}
        onSendJournalToAi={onSend}
        onOpenFullSheet={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: "Kirim ke saran AI" })).toBeNull();
    expect(screen.getByRole("link", { name: "Pengaturan" }).getAttribute("href")).toBe(
      "/settings#ai-privasi",
    );

    // Saat izin aktif & catatan kosong: tombol ada tapi nonaktif
    rerender(
      <TodaySentencePanel
        log={{ ...baseLog, journal_text: "   " }}
        showDefaultHint={false}
        embedded
        onPatch={vi.fn()}
        onJournalChange={vi.fn()}
        includeJournalInAi={true}
        onSendJournalToAi={onSend}
        onOpenFullSheet={vi.fn()}
      />,
    );

    const disabledBtn = screen.getByRole("button", {
      name: "Kirim ke saran AI",
    }) as HTMLButtonElement;
    expect(disabledBtn.disabled).toBe(true);

    // Saat izin aktif & catatan terisi: klik tombol memanggil onSendJournalToAi
    rerender(
      <TodaySentencePanel
        log={{ ...baseLog, journal_text: "Kepala agak berat habis rapat." }}
        showDefaultHint={false}
        embedded
        onPatch={vi.fn()}
        onJournalChange={vi.fn()}
        includeJournalInAi={true}
        onSendJournalToAi={onSend}
        onOpenFullSheet={vi.fn()}
      />,
    );

    const activeBtn = screen.getByRole("button", {
      name: "Kirim ke saran AI",
    }) as HTMLButtonElement;
    expect(activeBtn.disabled).toBe(false);
    fireEvent.click(activeBtn);
    expect(onSend).toHaveBeenCalledTimes(1);
  });
});

describe("Komponen UI: AuthClient beranimasi interaktif (FRONTEND.md 8.8)", () => {
  it("merender tepat 1 tokoh Betra yang berganti ekspresi tiap pindah kolom (Email→Berpikir/Kaget, Sandi→Malu/Kaget, Lengkap→Lega)", () => {
    const { container } = render(<AuthClient />);

    const charWrap = () =>
      container.querySelector("[data-auth-character]") as HTMLElement;
    expect(container.querySelectorAll("[data-auth-character]").length).toBe(1);
    expect(charWrap().getAttribute("data-auth-character")).toBe("Segar");

    const emailInput = screen.getByLabelText("Email");
    const pwInput = screen.getByLabelText("Kata sandi");

    // Fokus email → Berpikir, ketik '@' → Kaget (mulut menganga)
    fireEvent.focus(emailInput);
    expect(charWrap().getAttribute("data-auth-character")).toBe("Berpikir");
    fireEvent.change(emailInput, { target: { value: "raka@" } });
    expect(charWrap().getAttribute("data-auth-character")).toBe("Kaget");
    fireEvent.change(emailInput, { target: { value: "raka@circaday.app" } });
    expect(charWrap().getAttribute("data-auth-character")).toBe("Lega");

    // Pindah fokus ke kata sandi → Malu (menutup mata), klik mata → Kaget (menganga)
    fireEvent.focus(pwInput);
    expect(charWrap().getAttribute("data-auth-character")).toBe("Malu");
    fireEvent.click(screen.getByRole("button", { name: "Tampilkan sandi" }));
    expect(charWrap().getAttribute("data-auth-character")).toBe("Kaget");

    fireEvent.blur(pwInput);
    fireEvent.change(pwInput, { target: { value: "rahasia123" } });
    expect(charWrap().getAttribute("data-auth-character")).toBe("Lega");
    expect(screen.getByText("100%")).toBeTruthy();

    // Pindah ke tab Daftar & fokus Nama panggilan → Kaget (menganga)
    fireEvent.click(screen.getByRole("radio", { name: "Daftar" }));
    fireEvent.focus(screen.getByLabelText("Nama panggilan"));
    expect(charWrap().getAttribute("data-auth-character")).toBe("Kaget");
    expect(
      screen.getByRole("button", { name: "Masuk sebagai juri" }),
    ).toBeTruthy();
  });
});
