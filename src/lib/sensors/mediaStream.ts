/**
 * Pembungkus aman getUserMedia (README 5.4 & FRONTEND.md 12).
 * Menjamin semua track dimatikan via track.stop() saat sesi selesai, batal, atau pindah halaman.
 */

export interface ManagedMediaStream {
  stream: MediaStream;
  stop: () => void;
}

export async function openCameraStream(): Promise<ManagedMediaStream> {
  if (
    typeof navigator === "undefined" ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== "function"
  ) {
    throw new Error("CAMERA_UNSUPPORTED");
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: "user",
      width: { ideal: 640 },
      height: { ideal: 480 },
    },
    audio: false,
  });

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

  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    for (const track of stream.getTracks()) {
      try {
        track.stop();
      } catch {
        // Abaikan
      }
    }
  };

  return { stream, stop };
}
