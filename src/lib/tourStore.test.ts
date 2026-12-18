import { beforeEach, describe, expect, it } from "vitest";
import { TOUR_STEPS } from "@/components/tour/BetraTour";
import { useTourStore } from "@/lib/stores/tourStore";

describe("Tur Betra", () => {
  beforeEach(() => useTourStore.setState({ seen: false, pending: false, active: false }));

  it("start mengaktifkan tur; finish/lewati menandai sudah dilihat", () => {
    useTourStore.getState().start();
    expect(useTourStore.getState().active).toBe(true);
    useTourStore.getState().finish();
    expect(useTourStore.getState()).toMatchObject({ active: false, seen: true });
  });

  it("pendaftar baru menunggu tur; selesai menghapus status menunggu", () => {
    useTourStore.getState().markNewUser();
    expect(useTourStore.getState().pending).toBe(true);
    useTourStore.getState().finish();
    expect(useTourStore.getState().pending).toBe(false);
  });

  it("reset mengembalikan status seen/pending/active agar tamu baru atau pasca-hapus data mendapat tur lagi", () => {
    useTourStore.getState().start();
    useTourStore.getState().finish();
    expect(useTourStore.getState().seen).toBe(true);
    useTourStore.getState().reset();
    expect(useTourStore.getState()).toMatchObject({
      seen: false,
      pending: false,
      active: false,
    });
  });

  it("enam langkah, ekspresinya bervariasi, judul & isi pendek", () => {
    expect(TOUR_STEPS).toHaveLength(6);
    expect(new Set(TOUR_STEPS.map((s) => s.expression)).size).toBeGreaterThanOrEqual(5);
    for (const s of TOUR_STEPS) {
      expect(s.title.length).toBeLessThanOrEqual(40);
      expect(s.body.length).toBeLessThanOrEqual(150);
    }
  });
});
