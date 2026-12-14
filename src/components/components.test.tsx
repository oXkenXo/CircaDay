// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Battery24 } from "@/components/battery/Battery24";
import { LandingHero } from "@/components/landing/LandingHero";
import { AccountPanel } from "@/components/settings/AccountPanel";
import { Button } from "@/components/ui/Button";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import { simulate } from "@/lib/engine/engine";
import { useProfileStore } from "@/lib/stores/profileStore";
import { useStatusStore } from "@/lib/stores/statusStore";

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
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

afterEach(() => {
  cleanup();
  useStatusStore.setState({ user: null, syncStatus: "local", lastSyncedAt: null });
  useProfileStore.setState({ displayName: "" });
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

    // Roving tabindex: ArrowRight memindahkan fokus ke sel ke-2
    fireEvent.keyDown(cells[0], { key: "ArrowRight" });
    expect(cells[1].getAttribute("tabindex")).toBe("0");
    expect(cells[0].getAttribute("tabindex")).toBe("-1");

    // End memindahkan ke sel ke-24, Home kembali ke sel pertama
    fireEvent.keyDown(cells[1], { key: "End" });
    expect(cells[23].getAttribute("tabindex")).toBe("0");
    fireEvent.keyDown(cells[23], { key: "Home" });
    expect(cells[0].getAttribute("tabindex")).toBe("0");

    // Tabel aksesibilitas untuk pembaca layar memiliki 24 baris
    const tableRows = container.querySelectorAll("table.sr-only tbody tr");
    expect(tableRows.length).toBe(24);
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
      "Lihat kapan energimu habis",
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
