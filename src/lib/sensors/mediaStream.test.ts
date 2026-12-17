import { describe, expect, it, vi } from "vitest";
import {
  cameraErrorMessage,
  cameraErrorShortStatus,
  classifyMediaError,
  openCameraStream,
} from "./mediaStream";

describe("mediaStream.ts — classifyMediaError & fallback constraint", () => {
  it("mengklasifikasikan insecure, unsupported, denied, busy, not_found, model, dan unknown", () => {
    expect(
      classifyMediaError(new Error("anything"), { isSecureContext: false }),
    ).toBe("insecure");
    expect(classifyMediaError(new Error("CAMERA_INSECURE"))).toBe("insecure");
    expect(classifyMediaError(new Error("CAMERA_UNSUPPORTED"))).toBe("unsupported");

    const mkErr = (name: string) => {
      const e = new Error(name);
      e.name = name;
      return e;
    };

    expect(classifyMediaError(mkErr("NotAllowedError"))).toBe("denied");
    expect(classifyMediaError(mkErr("SecurityError"))).toBe("denied");

    expect(classifyMediaError(mkErr("NotReadableError"))).toBe("busy");
    expect(classifyMediaError(mkErr("TrackStartError"))).toBe("busy");
    expect(classifyMediaError(mkErr("AbortError"))).toBe("busy");

    expect(classifyMediaError(mkErr("NotFoundError"))).toBe("not_found");
    expect(classifyMediaError(mkErr("OverconstrainedError"))).toBe("not_found");

    expect(classifyMediaError(new Error("wasm failed"), { isModelError: true })).toBe(
      "model",
    );
    expect(classifyMediaError(mkErr("MODEL_LOAD_ERROR"))).toBe("model");

    expect(classifyMediaError(new Error("something else"))).toBe("unknown");
  });

  it("cameraErrorMessage & cameraErrorShortStatus menghasilkan teks Indonesia sesuai spesifikasi", () => {
    expect(cameraErrorMessage("denied")).toContain("Klik ikon di kiri alamat");
    expect(cameraErrorMessage("busy")).toContain("Zoom, Meet, OBS");
    expect(cameraErrorMessage("not_found")).toBe(
      "Kamera tidak ditemukan di perangkat ini.",
    );
    expect(cameraErrorMessage("insecure")).toBe(
      "Kamera hanya bisa dibuka lewat https atau localhost.",
    );
    expect(cameraErrorMessage("model")).toBe(
      "Model deteksi gagal dimuat. Muat ulang halaman.",
    );
    expect(cameraErrorShortStatus("busy")).toBe("Kamera dipakai aplikasi lain");
  });

  it("openCameraStream mencoba ulang sekali dengan { video: true } saat OverconstrainedError", async () => {
    const fakeTrack = { stop: vi.fn() };
    const fakeStream = { getTracks: () => [fakeTrack] } as unknown as MediaStream;
    const overErr = new Error("Overconstrained");
    overErr.name = "OverconstrainedError";

    const getUserMedia = vi
      .fn()
      .mockRejectedValueOnce(overErr)
      .mockResolvedValueOnce(fakeStream);

    const origNavigator = globalThis.navigator;
    Object.defineProperty(globalThis, "navigator", {
      value: { mediaDevices: { getUserMedia } },
      configurable: true,
    });

    try {
      const managed = await openCameraStream();
      expect(getUserMedia).toHaveBeenCalledTimes(2);
      expect(getUserMedia).toHaveBeenNthCalledWith(2, {
        video: true,
        audio: false,
      });
      managed.stop();
      expect(fakeTrack.stop).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(globalThis, "navigator", {
        value: origNavigator,
        configurable: true,
      });
    }
  });
});
