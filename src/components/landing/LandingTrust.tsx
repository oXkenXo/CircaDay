"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import Link from "next/link";
import { Stage } from "@/components/ui/Stage";
import { formatHour } from "@/lib/format";
import { FACTOR_ORDER, FACTORS } from "@/lib/howItWorks";
import { useTabVisible } from "@/lib/motion";

const AWAKE_HOURS = 17.5; // 06.00 → 23.30
const WAKE_HOUR = 6;
const AWAKE_FRAC = AWAKE_HOURS / 24;
const S_MIN = 0.16;
const S_PEAK = 0.88;

/**
 * Proses S (Borbély 1982): naik eksponensial melengkung saat terjaga (06.00 → 23.30),
 * lalu turun eksponensial mulus saat tidur (23.30 → 06.00) kembali persis ke S_MIN —
 * 100% kontinu tanpa patahan.
 */
function processS(t: number): number {
  const u = ((t % 1) + 1) % 1;
  if (u <= AWAKE_FRAC) {
    const f = u / AWAKE_FRAC;
    const k = 1.95;
    const norm = (1 - Math.exp(-k * f)) / (1 - Math.exp(-k));
    return S_MIN + (S_PEAK - S_MIN) * norm;
  }
  const f = (u - AWAKE_FRAC) / (1 - AWAKE_FRAC);
  const k = 2.2;
  const norm = (Math.exp(-k * f) - Math.exp(-k)) / (1 - Math.exp(-k));
  return S_MIN + (S_PEAK - S_MIN) * norm;
}

/**
 * Proses C (irama sirkadian 24 jam): puncak kesiagaan sore/pagi + penurunan ringan
 * pasca-makan siang (~14.00) + palung terdalam dini hari (~03.30).
 */
function processC(t: number): number {
  const clock = (WAKE_HOUR + t * 24) % 24;
  const primary = Math.cos(((clock - 16.5) / 24) * Math.PI * 2);
  const dip = -0.22 * Math.exp(-Math.pow((clock - 14.0) / 1.9, 2));
  const raw = 0.52 + 0.24 * primary + dip;
  return Math.max(0.14, Math.min(0.84, raw));
}

/**
 * Kurva dua proses (Borbély 1982) di atas Stage instrumen:
 * - Kurva eksponensial halus Proses S (tekanan tidur) & gelombang sirkadian Proses C
 * - Pemindai waktu 24 jam meluncur 60fps tanpa jitter + bisa diarahkan kursor/sentuhan
 * - Otomatis jeda di luar viewport, saat tab tersembunyi, atau prefers-reduced-motion (DESIGN 9.4).
 */
function TwoProcessCurve() {
  const uid = useId().replace(/:/g, "");
  const reduced = useReducedMotion();
  const visible = useTabVisible();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [inViewport, setInViewport] = useState(true);
  const [hoverProgress, setHoverProgress] = useState<number | null>(null);
  const [autoProgress, setAutoProgress] = useState(0.36);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const el = rootRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInViewport(entry.isIntersecting);
      },
      { rootMargin: "80px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Satu siklus 24 jam mulus per 16 detik (jeda saat hover, offscreen, tab tersembunyi, atau reduced motion)
  useEffect(() => {
    if (reduced || !visible || !inViewport || hoverProgress !== null) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      setAutoProgress((p) => (p + dt / 16) % 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced, visible, inViewport, hoverProgress]);

  const progress = hoverProgress ?? autoProgress;

  const W = 420;
  const H = 184;
  const padL = 12;
  const padR = 12;
  const padT = 16;
  const padB = 14;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (t: number) => padL + t * plotW;
  const toY = (v: number) => padT + (1 - v) * plotH;

  const { pathS, areaS, pathC, sleepX } = useMemo(() => {
    const N = 96;
    const ptsS: string[] = [];
    const ptsC: string[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const x = padL + t * plotW;
      const yS = padT + (1 - processS(t)) * plotH;
      const yC = padT + (1 - processC(t)) * plotH;
      ptsS.push(`${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${yS.toFixed(2)}`);
      ptsC.push(`${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${yC.toFixed(2)}`);
    }
    const lineS = ptsS.join(" ");
    const baseY = (padT + plotH).toFixed(2);
    const fillS = `${lineS} L ${(padL + plotW).toFixed(2)} ${baseY} L ${padL.toFixed(2)} ${baseY} Z`;
    return {
      pathS: lineS,
      areaS: fillS,
      pathC: ptsC.join(" "),
      sleepX: padL + AWAKE_FRAC * plotW,
    };
  }, [plotW, plotH]);

  const nowX = toX(progress);
  const valS = processS(progress);
  const valC = processC(progress);
  const nowYS = toY(valS);
  const nowYC = toY(valC);
  const isSleep = progress > AWAKE_FRAC;
  const isHighPressure = !isSleep && valS >= 0.72;
  const clockDec = (WAKE_HOUR + progress * 24) % 24;
  const sPct = Math.round(valS * 100);
  const cPct = Math.round(valC * 100);

  const handlePointerScrub = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = (clientX - rect.left) / rect.width;
    const svgX = ratio * W;
    const t = Math.max(0, Math.min(1, (svgX - padL) / plotW));
    setHoverProgress(t);
  };

  return (
    <div ref={rootRef} className="flex flex-col gap-3.5">
      {/* Kepala telemetri langsung (>= 14px, angka tabular) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stage-line">
        <div className="flex items-center gap-2.5 tabular">
          <span className="font-display font-bold text-[22px] leading-none text-on-stage">
            {formatHour(clockDec)}
          </span>
          <span
            className={`text-[14px] font-medium px-2 py-0.5 rounded-[4px] border ${
              isSleep
                ? "border-stage-line text-on-stage-2 bg-stage-well"
                : isHighPressure
                  ? "border-accent/50 text-accent bg-accent/10"
                  : "border-stage-segar/40 text-stage-segar bg-stage-well"
            }`}
          >
            {isSleep ? "Fase tidur" : isHighPressure ? "Tekanan puncak" : "Terjaga"}
          </span>
        </div>

        <div className="flex items-center gap-4 text-[14px] tabular">
          <span className="text-on-stage-2">
            S{" "}
            <strong className="font-medium text-on-stage">{sPct}%</strong>
          </span>
          <span className="text-on-stage-2">
            C{" "}
            <strong className="font-medium text-stage-cukup">{cPct}%</strong>
          </span>
        </div>
      </div>

      {/* Kanvas instrumen SVG kurva dua proses (interaktif hover/usap) */}
      <div className="rounded-[4px] bg-stage-well border border-stage-line p-2.5">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="Kurva model dua proses Borbély: tekanan tidur S naik eksponensial saat terjaga dan turun saat tidur, berdampingan dengan irama sirkadian C"
          className="w-full h-auto block cursor-crosshair touch-none"
          shapeRendering="geometricPrecision"
          onPointerMove={(e) => handlePointerScrub(e.clientX)}
          onPointerDown={(e) => handlePointerScrub(e.clientX)}
          onPointerLeave={() => setHoverProgress(null)}
        >
          <defs>
            <linearGradient id={`s-stroke-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--stage-segar)" />
              <stop offset="56%" stopColor="var(--stage-cukup)" />
              <stop offset="72%" stopColor="var(--accent)" />
              <stop offset="100%" stopColor="var(--stage-segar)" />
            </linearGradient>
            <linearGradient id={`s-fill-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--stage-segar)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--stage-segar)" stopOpacity="0.01" />
            </linearGradient>
            <pattern
              id={`sleep-hatch-${uid}`}
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="8"
                stroke="var(--stage-line)"
                strokeWidth="1.5"
                strokeOpacity="0.7"
              />
            </pattern>
            <clipPath id={`trail-clip-${uid}`}>
              <rect x={padL} y={0} width={Math.max(0, nowX - padL)} height={H} />
            </clipPath>
          </defs>

          {/* Zona tidur 23.30 → 06.00 berarsir selaras Battery24 */}
          <rect
            x={sleepX}
            y={padT}
            width={padL + plotW - sleepX}
            height={plotH}
            fill={`url(#sleep-hatch-${uid})`}
          />

          {/* Garis kisi horizontal halus (25%, 50%, 75%) */}
          {[0.25, 0.5, 0.75].map((lvl) => (
            <line
              key={lvl}
              x1={padL}
              y1={toY(lvl)}
              x2={padL + plotW}
              y2={toY(lvl)}
              stroke="var(--stage-line)"
              strokeWidth="1"
              strokeDasharray="2 4"
            />
          ))}

          {/* Garis batas awal tidur 23.30 */}
          <line
            x1={sleepX}
            y1={padT}
            x2={sleepX}
            y2={padT + plotH}
            stroke="var(--stage-line)"
            strokeWidth="1"
            strokeDasharray="4 3"
          />

          {/* Sumbu dasar */}
          <line
            x1={padL}
            y1={padT + plotH}
            x2={padL + plotW}
            y2={padT + plotH}
            stroke="var(--stage-line)"
            strokeWidth="1"
          />

          {/* Area di bawah Proses S yang sudah terlewati pemindai */}
          <path
            d={areaS}
            fill={`url(#s-fill-${uid})`}
            clipPath={`url(#trail-clip-${uid})`}
          />

          {/* Kurva Proses C (irama sirkadian, putus-putus lembut) */}
          <path
            d={pathC}
            fill="none"
            stroke="var(--stage-cukup)"
            strokeOpacity="0.75"
            strokeWidth="1.75"
            strokeDasharray="5 4"
            strokeLinecap="round"
          />

          {/* Kurva Proses S dasar (redup untuk bagian yang belum dilewati) */}
          <path
            d={pathS}
            fill="none"
            stroke={`url(#s-stroke-${uid})`}
            strokeOpacity="0.34"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Kurva Proses S menyala hingga titik pemindai */}
          <path
            d={pathS}
            fill="none"
            stroke={`url(#s-stroke-${uid})`}
            strokeWidth="2.75"
            strokeLinecap="round"
            clipPath={`url(#trail-clip-${uid})`}
          />

          {/* Garis pemindai vertikal + konektor selisih S ↔ C */}
          <line
            x1={nowX}
            y1={padT}
            x2={nowX}
            y2={padT + plotH}
            stroke="var(--on-stage-2)"
            strokeOpacity="0.35"
            strokeWidth="1"
          />
          <line
            x1={nowX}
            y1={Math.min(nowYS, nowYC)}
            x2={nowX}
            y2={Math.max(nowYS, nowYC)}
            stroke={isHighPressure ? "var(--accent)" : "var(--stage-segar)"}
            strokeOpacity="0.85"
            strokeWidth="2"
          />

          {/* Titik hidup pada Proses C */}
          <circle
            cx={nowX}
            cy={nowYC}
            r="3.5"
            fill="var(--stage)"
            stroke="var(--stage-cukup)"
            strokeWidth="2"
          />

          {/* Titik hidup + cincin halo terkendali pada Proses S */}
          <circle
            cx={nowX}
            cy={nowYS}
            r="9"
            fill={isHighPressure ? "var(--accent)" : "var(--stage-segar)"}
            fillOpacity="0.22"
          />
          <circle
            cx={nowX}
            cy={nowYS}
            r="4.5"
            fill={isHighPressure ? "var(--accent)" : "var(--stage-segar)"}
            stroke="var(--stage)"
            strokeWidth="1.75"
          />
        </svg>

        {/* Sumbu jam proporsional dalam HTML (>= 14px, tanpa teks SVG kecil) */}
        <div className="flex items-center justify-between pt-2 px-1 text-[14px] text-on-stage-2 tabular">
          <span>06.00</span>
          <span>12.00</span>
          <span>18.00</span>
          <span className="text-on-stage">23.30</span>
          <span>06.00</span>
        </div>
      </div>

      {/* Legenda ringkas + keterangan riset */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[14px] text-on-stage-2">
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="w-4 h-[2.5px] rounded-full bg-stage-segar"
          />
          <span>Tekanan tidur (S)</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="w-4 h-0 border-t-2 border-dashed border-stage-cukup"
          />
          <span>Irama tubuh (C)</span>
        </span>
      </div>

      <p className="text-[14px] text-on-stage-2 leading-[1.55]">
        Model dua proses (Borbély 1982): tekanan tidur naik melengkung selama
        terjaga lalu turun saat tidur, berdampingan dengan irama harian tubuh —
        kerangka yang sama dipakai baterai 24 sel.
      </p>
    </div>
  );
}

/**
 * Bagian landing "Kenapa bisa dipercaya" (FR-47, FRONTEND 8.0): terbelah 7/5, tanpa kartu.
 */
export function LandingTrust() {
  return (
    <section
      id="landasan"
      aria-labelledby="sec-landasan"
      className="bg-bg py-16 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8">
        <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-8 items-center">
          {/* Kiri 7: faktor + sumber sebagai baris bergaris rambut */}
          <div className="col-span-4 md:col-span-8 lg:col-span-7 flex flex-col gap-5 min-w-0 order-2 lg:order-1">
            <h2 id="sec-landasan" className="text-page-title text-ink">
              Bukan tebakan.{" "}
              <span className="font-normal text-ink-2">
                Dibangun dari riset tidur.
              </span>
            </h2>

            <ul className="flex flex-col divide-y divide-border border-y border-border">
              {FACTOR_ORDER.map((id) => {
                const f = FACTORS[id];
                return (
                  <li
                    key={id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-3"
                  >
                    <span className="text-[15px] font-medium text-ink sm:w-[110px] shrink-0">
                      {f.label}
                    </span>
                    <span className="text-[15px] text-ink-2 leading-[1.55] flex-1 min-w-0">
                      {f.finding}
                    </span>
                    <span className="text-[14px] text-ink-2 tabular sm:text-right shrink-0">
                      {f.source}
                    </span>
                  </li>
                );
              })}
              <li className="py-3.5 text-[15px] text-ink-2 leading-[1.55]">
                Bobot angkanya masih perkiraan awal dan bisa dikalibrasi.
              </li>
            </ul>

            <div>
              <Link
                href="/cara-kerja"
                className="inline-flex items-center min-h-11 text-[15px] font-medium text-ink link-clean"
              >
                Lihat cara kerjanya →
              </Link>
            </div>
          </div>

          {/* Kanan 5: panggung instrumen kurva dua proses yang hidup & bisa diarahkan */}
          <div className="col-span-4 md:col-span-8 lg:col-span-5 min-w-0 order-1 lg:order-2">
            <Stage
              ariaLabel="Visualisasi interaktif model dua proses Borbély 1982"
              className="!p-5 sm:!p-6"
            >
              <TwoProcessCurve />
            </Stage>
          </div>
        </div>
      </div>
    </section>
  );
}
