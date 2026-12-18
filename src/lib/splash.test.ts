import { describe, expect, it } from "vitest";
import { splashDrops, splashPath } from "@/lib/splash";

describe("splashPath & splashDrops (DESIGN 4.9 percikan energi)", () => {
  it("deterministik untuk seed yang sama dan berbeda untuk seed bertetangga", () => {
    const a1 = splashPath(11, 7, 0.28);
    const a2 = splashPath(11, 7, 0.28);
    const b = splashPath(12, 7, 0.28);

    expect(a1).toBe(a2);
    expect(a1).not.toBe(b);
  });

  it("menghasilkan path SVG kubik tertutup yang valid (M...C...Z) tanpa NaN", () => {
    for (const seed of [-5, 0, 1, 7, 11, 23, 37, 999]) {
      const d = splashPath(seed);
      expect(d.startsWith("M ")).toBe(true);
      expect(d.endsWith(" Z")).toBe(true);
      expect(d.includes(" C ")).toBe(true);
      expect(d).not.toMatch(/NaN|Infinity|undefined/);
      expect(d.match(/ C /g)?.length).toBe(7);
    }
  });

  it("menjaga batas aman saat points atau wobble ekstrem", () => {
    const dLow = splashPath(4, 2, -1);
    const dHigh = splashPath(4, 99, 5);
    const dNan = splashPath(Number.NaN, Number.NaN, Number.NaN);

    for (const d of [dLow, dHigh, dNan]) {
      expect(d.startsWith("M ")).toBe(true);
      expect(d.endsWith(" Z")).toBe(true);
      expect(d).not.toMatch(/NaN|Infinity|undefined/);
    }
    expect(dLow.match(/ C /g)?.length).toBe(4);
    expect(dHigh.match(/ C /g)?.length).toBe(16);
  });

  it("splashDrops menghasilkan 1–3 tetes kecil deterministik di dalam viewBox 200x200", () => {
    const d1 = splashDrops(11);
    const d2 = splashDrops(11);
    expect(d1).toEqual(d2);
    expect(d1.length).toBeGreaterThanOrEqual(1);
    expect(d1.length).toBeLessThanOrEqual(3);

    for (const drop of d1) {
      expect(drop.cx).toBeGreaterThanOrEqual(14);
      expect(drop.cx).toBeLessThanOrEqual(186);
      expect(drop.cy).toBeGreaterThanOrEqual(14);
      expect(drop.cy).toBeLessThanOrEqual(186);
      expect(drop.rx).toBeGreaterThan(0);
      expect(drop.ry).toBeGreaterThan(0);
      expect(drop.driftPx).toBeGreaterThanOrEqual(4);
      expect(drop.driftPx).toBeLessThanOrEqual(8);
    }
  });
});

