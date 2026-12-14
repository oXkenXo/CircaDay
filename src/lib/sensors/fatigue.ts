/**
 * Perhitungan Indeks Kelelahan F (0–100) dari blendshape MediaPipe FaceLandmarker (README 5.1).
 * Fungsi murni agar mudah diuji unit & kalibrasi lewat panel debug (?debug=1).
 */

export interface FatigueFrameSample {
  faceDetected: boolean;
  eyeBlinkAvg: number; // rata-rata eyeBlinkLeft & eyeBlinkRight (0..1)
  eyeSquintAvg: number; // rata-rata eyeSquintLeft & eyeSquintRight (0..1)
  browDownAvg: number; // rata-rata browDownLeft & browDownRight (0..1)
  jawOpen: number; // 0..1
}

export interface FatigueScanResult {
  valid: boolean;
  faceRatio: number;
  score: number; // 0..100 (dibulatkan)
  blinksPerMin: number;
  perclos: number;
  yawnRatio: number;
}

export function computeFatigueFromFrames(
  frames: FatigueFrameSample[],
  durationSec = 10,
): FatigueScanResult {
  if (frames.length === 0) {
    return { valid: false, faceRatio: 0, score: 0, blinksPerMin: 0, perclos: 0, yawnRatio: 0 };
  }

  const detected = frames.filter((f) => f.faceDetected);
  const faceRatio = detected.length / frames.length;

  // Scan sah jika wajah terdeteksi pada >= 70% frame (README 5.1)
  if (faceRatio < 0.7 || detected.length === 0) {
    return {
      valid: false,
      faceRatio,
      score: 0,
      blinksPerMin: 0,
      perclos: 0,
      yawnRatio: 0,
    };
  }

  // Hitung jumlah kedipan dengan histeresis: naik > 0.42 lalu turun <= 0.30
  let blinkCount = 0;
  let inBlink = false;
  let squintSum = 0;
  let browSum = 0;
  let droopySum = 0;
  let yawnSum = 0;
  let yawnPeak = 0;

  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

  for (const f of detected) {
    if (!inBlink && f.eyeBlinkAvg > 0.42) {
      inBlink = true;
    } else if (inBlink && f.eyeBlinkAvg <= 0.3) {
      blinkCount += 1;
      inBlink = false;
    }

    squintSum += f.eyeSquintAvg;
    browSum += f.browDownAvg;
    droopySum += clamp01((f.eyeBlinkAvg - 0.18) / 0.37);
    const yawnFrame = clamp01((f.jawOpen - 0.38) / 0.27);
    yawnSum += yawnFrame;
    if (yawnFrame > yawnPeak) yawnPeak = yawnFrame;
  }

  const effectiveSec = Math.max(1, durationSec);
  const blinksPerMin = (blinkCount / effectiveSec) * 60;
  const P = droopySum / detected.length;
  const squintMean = squintSum / detected.length;
  const browMean = browSum / detected.length;
  const sNorm = clamp01((squintMean - 0.06) / 0.34);
  const bNorm = clamp01((browMean - 0.04) / 0.28);
  const yawnMean = yawnSum / detected.length;
  const Y = Math.max(yawnMean, yawnPeak * 0.6);
  const K = Math.max(
    clamp01((blinksPerMin - 16) / 16),
    P > 0.15 ? clamp01((10 - blinksPerMin) / 10) * 0.7 : 0,
  );

  // Bobot gabungan 0..100 terkalibrasi (PRD 5.1 eq. 11)
  const rawScore =
    Math.min(1, 0.35 * P + 0.25 * sNorm + 0.15 * K + 0.15 * Y + 0.1 * bNorm) * 100;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  return {
    valid: true,
    faceRatio,
    score,
    blinksPerMin: Number(blinksPerMin.toFixed(1)),
    perclos: Number(P.toFixed(3)),
    yawnRatio: Number(Y.toFixed(3)),
  };
}

/**
 * Ekstrak sudut yaw & pitch (derajat) dari matriks 4x4 kolom-mayor MediaPipe
 * `facialTransformationMatrixes` untuk kamera depan (`facingMode: "user"`):
 * - yawDeg > 0 saat pengguna menoleh ke kanannya sendiri (r02 < 0, r22 > 0).
 * - pitchDeg > 0 saat pengguna menunduk dagu ke dada (r12 < 0, r22 > 0).
 */
export function extractHeadAngles(matrix: Float32Array | number[]): {
  yawDeg: number;
  pitchDeg: number;
} {
  if (matrix.length < 16) return { yawDeg: 0, pitchDeg: 0 };
  const r02 = matrix[8];
  const r12 = matrix[9];
  const r22 = matrix[10];

  const yawRad = Math.atan2(-r02, r22);
  const pitchRad = Math.atan2(-r12, Math.hypot(r02, r22));

  return {
    yawDeg: (yawRad * 180) / Math.PI,
    pitchDeg: (pitchRad * 180) / Math.PI,
  };
}

export function fatigueSummarySentence(score: number): string {
  if (score >= 65) return "Kamu tampak cukup lelah. Baterai sudah disesuaikan.";
  if (score >= 35) return "Ada tanda kelelahan ringan. Baterai sudah disesuaikan.";
  return "Wajahmu tampak cukup segar. Baterai sudah disesuaikan.";
}
