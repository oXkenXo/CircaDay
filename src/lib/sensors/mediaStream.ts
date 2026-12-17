/**
 * Pembungkus aman getUserMedia + klasifikasi error kamera (README 5.4 & FRONTEND.md 12).
 * Menjamin semua track dimatikan via track.stop() saat sesi selesai, batal, atau pindah halaman.
 */

export type CameraErrorKind =
  | "insecure"
  | "unsupported"
  | "denied"
  | "busy"
  | "not_found"
  | "model"
  | "unknown";

export type CameraFeature = "fatigue_scan" | "recovery" | "work_mode";

export interface ManagedMediaStream {
  stream: MediaStream;
  stop: () => void;
}

export interface ClassifyMediaErrorOptions {
  isSecureContext?: boolean;
  isModelError?: boolean;
}

/**
 * Mengklasifikasikan error getUserMedia / MediaPipe secara murni agar UI bisa menampilkan
 * alasan yang tepat beserta langkah perbaikan.
 */
export function classifyMediaError(
  err: unknown,
  opts: ClassifyMediaErrorOptions = {},
): CameraErrorKind {
  const errObj = err as { name?: unknown; message?: unknown } | null | undefined;
  const name = typeof errObj?.name === "string" ? errObj.name : "";
  const message = typeof errObj?.message === "string" ? errObj.message : "";

  if (
    opts.isModelError ||
    name === "MODEL_LOAD_ERROR" ||
    message === "MODEL_LOAD_ERROR"
  ) {
    return "model";
  }

  const secure =
    typeof opts.isSecureContext === "boolean"
      ? opts.isSecureContext
      : typeof window !== "undefined"
        ? window.isSecureContext
        : true;

  if (!secure || message === "CAMERA_INSECURE") {
    return "insecure";
  }

  if (message === "CAMERA_UNSUPPORTED" || message === "MIC_UNSUPPORTED") {
    return "unsupported";
  }

  if (
    name === "NotAllowedError" ||
    name === "PermissionDeniedError" ||
    name === "SecurityError"
  ) {
    return "denied";
  }

  if (
    name === "NotReadableError" ||
    name === "TrackStartError" ||
    name === "AbortError"
  ) {
    return "busy";
  }

  if (
    name === "NotFoundError" ||
    name === "DevicesNotFoundError" ||
    name === "OverconstrainedError" ||
    name === "ConstraintNotSatisfiedError"
  ) {
    return "not_found";
  }

  return "unknown";
}

/** Pesan bahasa Indonesia + langkah perbaikan untuk setiap kategori error kamera. */
export function cameraErrorMessage(kind: CameraErrorKind): string {
  switch (kind) {
    case "denied":
      return "Izin kamera ditolak. Klik ikon di kiri alamat → Kamera: Izinkan, lalu coba lagi.";
    case "busy":
      return "Kamera sedang dipakai aplikasi lain (Zoom, Meet, OBS). Tutup dulu, lalu coba lagi.";
    case "not_found":
      return "Kamera tidak ditemukan di perangkat ini.";
    case "insecure":
      return "Kamera hanya bisa dibuka lewat https atau localhost.";
    case "model":
      return "Model deteksi gagal dimuat. Muat ulang halaman.";
    case "unsupported":
      return "Browser ini tidak mendukung akses kamera. Kamu bisa lanjut tanpa kamera.";
    case "unknown":
    default:
      return "Kamera gagal dibuka. Coba lagi atau lanjut tanpa kamera.";
  }
}

/** Status ringkas untuk pita Mode kerja agar padat tanpa spam notifikasi. */
export function cameraErrorShortStatus(kind: CameraErrorKind): string {
  switch (kind) {
    case "denied":
      return "Izin kamera ditolak";
    case "busy":
      return "Kamera dipakai aplikasi lain";
    case "not_found":
      return "Kamera tidak ditemukan";
    case "insecure":
      return "Butuh https atau localhost";
    case "model":
      return "Model deteksi gagal dimuat";
    case "unsupported":
      return "Kamera tidak didukung";
    case "unknown":
    default:
      return "Kamera tidak bisa dibuka";
  }
}

/**
 * Mengirim log WARN ringan (hanya { feature, kind }, tanpa teks bebas) ke server.
 * Bersifat best-effort dan tidak pernah memunculkan error ke pengguna.
 */
export function reportCameraError(
  feature: CameraFeature,
  kind: CameraErrorKind,
): void {
  if (typeof fetch !== "function") return;
  try {
    void fetch("/api/logs/sensor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feature, kind }),
      keepalive: true,
    }).catch(() => {
      // Abaikan saat luring atau server tidak tersedia
    });
  } catch {
    // Abaikan
  }
}

function wrapManagedStream(stream: MediaStream): ManagedMediaStream {
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    for (const track of stream.getTracks()) {
      try {
        track.stop();
      } catch {
        // Abaikan jika track sudah berhenti
      }
    }
  };
  return { stream, stop };
}

export async function openCameraStream(): Promise<ManagedMediaStream> {
  if (typeof window !== "undefined" && window.isSecureContext === false) {
    throw new Error("CAMERA_INSECURE");
  }

  if (
    typeof navigator === "undefined" ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== "function"
  ) {
    throw new Error("CAMERA_UNSUPPORTED");
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user",
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
      audio: false,
    });
  } catch (err) {
    const name =
      typeof (err as { name?: unknown } | null)?.name === "string"
        ? (err as { name: string }).name
        : "";
    // Jika constraint facingMode/resolusi ditolak kamera tertentu, coba ulang sekali dengan { video: true }
    if (
      name === "OverconstrainedError" ||
      name === "ConstraintNotSatisfiedError"
    ) {
      stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
    } else {
      throw err;
    }
  }

  return wrapManagedStream(stream);
}

/**
 * Membuka mikrofon dengan pemrosesan audio dimatikan (README 5.2)
 * agar pengukuran dBFS relatif tidak dikacaukan AGC / noiseSuppression.
 */
export async function openMicStream(): Promise<ManagedMediaStream> {
  if (
    typeof navigator === "undefined" ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== "function"
  ) {
    throw new Error("MIC_UNSUPPORTED");
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    video: false,
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    },
  });

  return wrapManagedStream(stream);
}
