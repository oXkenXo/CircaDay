"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import Link from "next/link";
import { FACTOR_ORDER, FACTORS } from "@/lib/howItWorks";
import { useTabVisible } from "@/lib/motion";

/**
 * Kurva dua proses (Borbély) yang terus bergerak pelan — data dari mesin bukan ilustrasi:
 * proses S (tekanan tidur) naik saat terjaga dan turun saat tidur; titik "sekarang" berjalan.
 * Berhenti di luar viewport, tab tersembunyi, dan reduced motion (DESIGN 9.4).
 */
function TwoProcessCurve() {
  const reduced = useReducedMotion();
  const visible = useTabVisible();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [inViewport, setInViewport] = useState(true);
  const [progress, setProgress] = useState(0.35);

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

  // Satu siklus 24 jam per ~24 detik (sangat pelan)
  useEffect(() => {
    if (reduced || !visible || !inViewport) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setProgress((p) => (p + dt / 24) % 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced, visible, inViewport]);

  const W = 320;
  const H = 150;
  const px = 20;
  const py = 16;
  const awakeFrac = 17.5 / 24;
  const wakeHour = 6;

  // Kurva proses S: naik selama terjaga (17,5 jam), turun selama tidur
  const curve = useMemo(() => {
    const pts: string[] = [];
    const N = 60;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      let s: number;
      if (t <= awakeFrac) {
        s = 0.32 + 0.5 * (t / awakeFrac);
      } else {
        s = 0.82 * (1 - (t - awakeFrac) / (1 - awakeFrac)) + 0.18;
      }
      const x = px + t * (W - px * 2);
      const y = py + (1 - s) * (H - py * 2);
      pts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(" ");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- awakeFrac konstanta (17.5/24)
  }, []);

  const nowX = px + progress * (W - px * 2);
  const nowS =
    progress <= awakeFrac
      ? 0.32 + 0.5 * (progress / awakeFrac)
      : 0.82 * (1 - (progress - awakeFrac) / (1 - awakeFrac)) + 0.18;
  const nowY = py + (1 - nowS) * (H - py * 2);
  const clock = ((wakeHour + progress * 24) % 24).toFixed(1);

  return (
    <div ref={rootRef} className="w-full" aria-hidden={reduced ? undefined : "false"}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Kurva dua proses: tekanan tidur naik saat terjaga dan turun saat tidur"
        className="w-full h-auto block"
        shapeRendering="geometricPrecision"
      >
        <line
          x1={px}
          y1={H - py}
          x2={W - px}
          y2={H - py}
          stroke="var(--border)"
          strokeWidth="1"
        />
        <path
          d={curve}
          fill="none"
          stroke="var(--cell-cukup)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <text
          x={px + (awakeFrac / 2) * (W - px * 2)}
          y={H - py + 12}
          textAnchor="middle"
          fontSize="11"
          fill="var(--ink-2)"
        >
          terjaga
        </text>
        <text
          x={px + (awakeFrac + (1 - awakeFrac) / 2) * (W - px * 2)}
          y={H - py + 12}
          textAnchor="middle"
          fontSize="11"
          fill="var(--ink-2)"
        >
          tidur
        </text>
        <circle
          cx={nowX}
          cy={nowY}
          r="4"
          fill="var(--cell-segar)"
          style={
            reduced
              ? undefined
              : { transition: "cx 0.2s linear, cy 0.2s linear" }
          }
        />
        <text
          x={Math.min(nowX, W - px - 26)}
          y={nowY - 8}
          fontSize="11"
          fill="var(--ink)"
        >
          {clock} h
        </text>
      </svg>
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

          {/* Kanan 5: kurva dua proses yang terus bergerak pelan */}
          <div className="col-span-4 md:col-span-8 lg:col-span-5 min-w-0 order-1 lg:order-2">
            <div className="rounded-[4px] border border-border bg-surface p-5">
              <TwoProcessCurve />
              <p className="text-[14px] text-ink-2 leading-[1.5] mt-3">
                Model dua proses (Borbély 1982): tekanan tidur naik selama
                terjaga dan turun saat tidur — kerangka yang sama dipakai
                baterai 24 sel.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
