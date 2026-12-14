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

  // Hitung jumlah kedipan: eyeBlink naik > 0.5 lalu turun <= 0.5
  let blinkCount = 0;
  let inBlink = false;
  let squintSum = 0;
  let browSum = 0;
  let yawnFrames = 0;
  let perclosFrames = 0;

  for (const f of detected) {
    if (!inBlink && f.eyeBlinkAvg > 0.5) {
      inBlink = true;
    } else if (inBlink && f.eyeBlinkAvg <= 0.5) {
      blinkCount += 1;
      inBlink = false;
    }

    squintSum += f.eyeSquintAvg;
    browSum += f.browDownAvg;
    if (f.jawOpen > 0.6) yawnFrames += 1;
    if (f.eyeBlinkAvg > 0.7) perclosFrames += 1;
  }

  const effectiveSec = Math.max(1, durationSec);
  const blinksPerMin = (blinkCount / effectiveSec) * 60;
  const K = Math.min(1, Math.max(0, (blinksPerMin - 15) / 15));
  const s = squintSum / detected.length;
  const b = browSum / detected.length;
  const Y = yawnFrames / detected.length;
  const P = perclosFrames / detected.length;

  // Bobot gabungan 0..100 sesuai komponen README 5.1
  const rawScore = (0.3 * P + 0.25 * K + 0.2 * Y + 0.15 * s + 0.1 * b) * 100;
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

/** Ekstrak sudut yaw & pitch (derajat) dari matriks 4x4 kolom-mayor MediaPipe facialTransformationMatrixes. */
export function extractHeadAngles(matrix: Float32Array | number[]): {
  yawDeg: number;
  pitchDeg: number;
} {
  if (matrix.length < 16) return { yawDeg: 0, pitchDeg: 0 };
  // Matriks rotasi R dari 4x4 column-major
  const r00 = matrix[0];
  const r10 = matrix[1];
  const r20 = matrix[2];
  const r21 = matrix[6];
  const r22 = matrix[10];

  const sy = Math.sqrt(r00 * r00 + r10 * r10);
  const pitchRad = Math.atan2(r21, r22);
  const yawRad = Math.atan2(-r20, sy);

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
