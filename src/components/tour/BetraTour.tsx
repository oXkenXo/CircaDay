"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Character, type CharacterExpression } from "@/components/battery/Character";
import type { Zone } from "@/lib/engine/engine";
import { EASE_OUT, SPRING_BOUNCY } from "@/lib/motion";
import { useTourStore } from "@/lib/stores/tourStore";
import { useUiStore } from "@/lib/stores/uiStore";

interface TourStep {
  id: string;
  /** Selector CSS target sorotan; bila tidak terlihat (mis. mobile), kartu tampil di tengah. */
  target: string | null;
  title: string;
  body: string;
  expression: CharacterExpression;
  zone: Zone;
  fill: number;
  /** Sorotan boleh disentuh/digeser; kartu dijauhkan dari sasaran. */
  interactive?: boolean;
}

/** Enam langkah (±30 detik). Ekspresi Betra mengikuti isi tiap langkah. */
export const TOUR_STEPS: TourStep[] = [
  {
    id: "halo",
    target: '[aria-label="Panggung baterai energi hari ini"]',
    title: "Halo, aku Betra",
    body: "Aku menghitung energimu jam demi jam selama 24 jam, dari tidur, kopi, dan layarmu.",
    expression: "Segar",
    zone: "Puncak",
    fill: 90,
  },
  {
    id: "angka",
    target: '[data-tour="angka"]',
    title: "Dua angka, dua waktu",
    body: "“Sekarang” adalah energimu saat ini. “Saat tidur nanti” adalah perkiraan sisa energimu di jam tidur.",
    expression: "Kaget",
    zone: "Stabil",
    fill: 55,
  },
  {
    id: "zona-merah",
    target: '[data-tour="baterai"]',
    title: "Merah artinya kehabisan",
    body: "Tiap sel adalah satu jam. Sel merah di dekat jam tidur menandakan kamu butuh jeda sebelum itu.",
    expression: "Lelah",
    zone: "Kritis",
    fill: 18,
  },
  {
    id: "geser",
    target: '[data-tour="baterai"]',
    title: "Coba geser sendiri",
    body: "Mode “coba ubah kebiasaan” sudah kunyalakan. Geser penanda kopi atau jam HP off, selnya langsung berubah.",
    expression: "Lega",
    zone: "Puncak",
    fill: 85,
    interactive: true,
  },
  {
    id: "lakukan",
    target: "#lakukan-ini",
    title: "Langkah paling berdampak",
    body: "Di sini aku tunjukkan satu hal yang paling menaikkan energimu, lengkap dengan perkiraan efeknya.",
    expression: "Berpikir",
    zone: "Stabil",
    fill: 60,
  },
  {
    id: "privasi",
    target: "#cek-kondisi",
    title: "Kamera cuma sebentar",
    body: "Scan wajah & postur menyalakan kamera sekitar 10 detik, lalu mati. Videonya tidak pernah keluar dari perangkatmu.",
    expression: "Malu",
    zone: "Rendah",
    fill: 40,
  },
];

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const PAD = 8;

function findVisible(selector: string | null): HTMLElement | null {
  if (!selector) return null;
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(selector));
  return (
    nodes.find((n) => {
      const r = n.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }) ?? null
  );
}

/**
 * Tur Betra: layar digelapkan kecuali satu elemen (sorotan meluncur antar langkah), interaksi
 * lain terkunci. Ada "Lewati" yang selalu terlihat, Esc menutup, fokus terjebak di kartu,
 * dan semua gerak dimatikan saat prefers-reduced-motion.
 */
export function BetraTour() {
  const active = useTourStore((s) => s.active);
  const finish = useTourStore((s) => s.finish);
  const reduced = useReducedMotion();

  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [rect, setRect] = useState<Rect | null>(null);
  const [vp, setVp] = useState({ w: 0, h: 0 });
  const cardRef = useRef<HTMLDivElement | null>(null);
  const nextRef = useRef<HTMLButtonElement | null>(null);
  const [cardH, setCardH] = useState(220);

  const step = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;

  const measure = useCallback(() => {
    setVp({ w: window.innerWidth, h: window.innerHeight });
    const el = findVisible(TOUR_STEPS[index].target);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({ x: r.left, y: r.top, w: r.width, h: r.height });
  }, [index]);

  // Mulai dari langkah pertama setiap kali tur dibuka.
  useEffect(() => {
    if (active) {
      const t = setTimeout(() => {
        setIndex(0);
        setDir(1);
      }, 0);
      return () => clearTimeout(t);
    }
  }, [active]);

  // Gulir target ke tengah (instan agar tidak berebut dengan sorotan), lalu ikuti posisinya tiap frame.
  // Sorotan hanya meluncur saat pindah langkah; setelah mapan ia menempel tepat di target (tanpa goyang).
  const [settled, setSettled] = useState(false);

  // Langkah interaktif: penanda hanya bisa digeser di mode "Coba ubah kebiasaan".
  // Aktifkan saat masuk langkah, kembalikan saat keluar (hanya bila tur yang menyalakannya).
  const interactiveNow = active && Boolean(TOUR_STEPS[index].interactive);
  useEffect(() => {
    if (!interactiveNow) return;
    const ui = useUiStore.getState();
    const turned = !ui.whatIfActive;
    if (turned) ui.toggleWhatIf();
    return () => {
      if (turned && useUiStore.getState().whatIfActive) useUiStore.getState().toggleWhatIf();
    };
  }, [interactiveNow]);
  useEffect(() => {
    if (!active) return;
    const el = findVisible(TOUR_STEPS[index].target);
    if (el) {
      // Langkah interaktif: sasaran di atas layar agar kartu punya ruang di bawahnya.
      el.style.scrollMarginTop = TOUR_STEPS[index].interactive ? "84px" : "";
      el.scrollIntoView({
        block: TOUR_STEPS[index].interactive ? "start" : "center",
        behavior: "auto",
      });
    }
    const t0 = setTimeout(() => setSettled(false), 0);
    const ts = setTimeout(() => setSettled(true), reduced ? 0 : 520);
    let raf = 0;
    let last = "";
    const tick = () => {
      const node = findVisible(TOUR_STEPS[index].target);
      const key = node
        ? (() => {
            const r = node.getBoundingClientRect();
            return `${Math.round(r.left)}|${Math.round(r.top)}|${Math.round(r.width)}|${Math.round(r.height)}`;
          })()
        : "none";
      if (key !== last) {
        last = key;
        measure();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      clearTimeout(t0);
      clearTimeout(ts);
      cancelAnimationFrame(raf);
    };
  }, [active, index, measure, reduced]);

  useEffect(() => {
    if (!active) return;
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [active, measure]);

  useEffect(() => {
    if (!active) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [active]);

  useLayoutEffect(() => {
    if (cardRef.current) setCardH(cardRef.current.offsetHeight);
  }, [index, active, vp.w]);

  const goNext = useCallback(() => {
    if (last) {
      finish();
      return;
    }
    setDir(1);
    setIndex((i) => i + 1);
  }, [finish, last]);
  const goPrev = useCallback(() => {
    setDir(-1);
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  // Papan ketik: Esc keluar, panah pindah langkah, Tab terjebak di dalam kartu.
  useEffect(() => {
    if (!active) return;
    nextRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        finish();
      } else if (e.key === "ArrowRight") {
        goNext();
      } else if (e.key === "ArrowLeft") {
        goPrev();
      } else if (e.key === "Tab" && cardRef.current) {
        const f = Array.from(
          cardRef.current.querySelectorAll<HTMLElement>("button:not([disabled])"),
        );
        if (f.length === 0) return;
        const first = f[0];
        const lastEl = f[f.length - 1];
        const cur = document.activeElement as HTMLElement | null;
        if (!cur || !cardRef.current.contains(cur)) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && cur === first) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && cur === lastEl) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [active, finish, goNext, goPrev]);

  if (!active) return null;

  const isNarrow = vp.w > 0 && vp.w < 768;
  const cardW = Math.min(isNarrow ? vp.w - 24 : 400, vp.w - 24);

  // Posisi kartu: mobile menempel bawah; desktop di bawah/atas sorotan, selain itu di tengah.
  let cardStyle: { left: number; top: number } = {
    left: Math.max(12, (vp.w - cardW) / 2),
    top: Math.max(12, (vp.h - cardH) / 2),
  };
  if (isNarrow) {
    cardStyle = { left: 12, top: Math.max(12, vp.h - cardH - 12) };
  } else if (rect) {
    const below = rect.y + rect.h + PAD + 16;
    const above = rect.y - PAD - 16 - cardH;
    const left = Math.min(Math.max(12, rect.x + rect.w / 2 - cardW / 2), vp.w - cardW - 12);
    if (step.interactive) {
      const room = vp.h - (rect.y + rect.h + PAD) - 12;
      cardStyle =
        room >= cardH + 8
          ? { left, top: rect.y + rect.h + PAD + 8 }
          : { left: Math.max(12, vp.w - cardW - 12), top: Math.max(12, vp.h - cardH - 12) };
    } else if (below + cardH <= vp.h - 12) cardStyle = { left, top: below };
    else if (above >= 12) cardStyle = { left, top: above };
    else cardStyle = { left: Math.min(Math.max(12, vp.w - cardW - 24), vp.w - cardW - 12), top: Math.max(12, vp.h - cardH - 24) };
  }

  const spot = rect
    ? { x: rect.x - PAD, y: rect.y - PAD, w: rect.w + PAD * 2, h: rect.h + PAD * 2 }
    : { x: vp.w / 2, y: vp.h / 2, w: 0, h: 0 };
  // Meluncur dengan tween halus hanya saat pindah langkah; setelah mapan mengikuti target tanpa jeda.
  const spotTop = spot.y;
  const spotLeft = spot.x;
  const spotW = spot.w;
  const spotH = spot.h;
  const mv = reduced || settled ? { duration: 0 } : { duration: 0.45, ease: EASE_OUT };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Tur Betra, langkah ${index + 1} dari ${TOUR_STEPS.length}`}
      className="fixed inset-0 z-[80] pointer-events-none"
    >
      {/* Penghadang klik. Langkah interaktif: lubang di atas sorotan agar bisa digeser. */}
      {step.interactive && rect ? (
        <>
          <div className="absolute left-0 right-0 top-0 pointer-events-auto" style={{ height: Math.max(0, spotTop) }} aria-hidden="true" />
          <div className="absolute left-0 right-0 bottom-0 pointer-events-auto" style={{ top: spotTop + spotH }} aria-hidden="true" />
          <div className="absolute left-0 pointer-events-auto" style={{ top: spotTop, height: spotH, width: Math.max(0, spotLeft) }} aria-hidden="true" />
          <div className="absolute right-0 pointer-events-auto" style={{ top: spotTop, height: spotH, left: spotLeft + spotW }} aria-hidden="true" />
        </>
      ) : (
        <div className="absolute inset-0 pointer-events-auto" aria-hidden="true" />
      )}

      {/* Sorotan: kotak transparan dengan bayangan raksasa; meluncur antar langkah */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ left: spot.x, top: spot.y, width: spot.w, height: spot.h }}
        transition={mv}
        className="absolute rounded-[6px] pointer-events-none"
        style={{
          boxShadow: "0 0 0 100vmax var(--scrim), 0 0 0 2px var(--stage-segar)",
        }}
      />

      <motion.div
        ref={cardRef}
        initial={false}
        animate={{ left: cardStyle.left, top: cardStyle.top }}
        transition={mv}
        style={{ width: cardW }}
        className="absolute rounded-[6px] bg-surface border border-border shadow-float p-4 sm:p-5 pointer-events-auto"
      >
        <div className="flex items-start gap-3">
          {/* Betra: berpindah ekspresi dan memantul tiap langkah */}
          <motion.div
            key={step.id}
            initial={reduced ? false : { scale: 0.7, rotate: dir * -8, y: 6 }}
            animate={{ scale: 1, rotate: 0, y: 0 }}
            transition={reduced ? { duration: 0.01 } : SPRING_BOUNCY}
            className="shrink-0 -mt-1"
          >
            <Character
              zone={step.zone}
              fill={step.fill}
              size={88}
              expression={step.expression}
              followCursor={false}
              breathing
              blinking
            />
          </motion.div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[14px] text-ink-2 tabular">
                {index + 1} dari {TOUR_STEPS.length}
              </p>
              <button
                type="button"
                onClick={finish}
                aria-label="Lewati tur"
                className="btn-press -mt-1 -mr-1 inline-flex items-center gap-1 h-9 px-2 rounded-[4px] text-[14px] text-ink-2 hover:text-ink cursor-pointer"
              >
                Lewati
                <X size={14} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
              </button>
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step.id}
                initial={reduced ? false : { opacity: 0, x: dir * 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? undefined : { opacity: 0, x: dir * -14 }}
                transition={reduced ? { duration: 0.01 } : { duration: 0.18, ease: EASE_OUT }}
              >
                <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-ink">
                  {step.title}
                </h2>
                <p className="text-[15px] text-ink-2 leading-[1.55] mt-1">{step.body}</p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-4">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {TOUR_STEPS.map((s, i) => (
              <span
                key={s.id}
                className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ${
                  i === index ? "w-5 bg-ink" : "w-1.5 bg-border"
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {index > 0 ? (
              <button
                type="button"
                onClick={goPrev}
                aria-label="Langkah sebelumnya"
                className="btn-press inline-flex items-center justify-center w-11 h-11 rounded-full border border-border hover:border-ink-2 text-ink cursor-pointer"
              >
                <ChevronLeft size={18} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
              </button>
            ) : null}
            <button
              ref={nextRef}
              type="button"
              onClick={goNext}
              className="btn-press inline-flex items-center gap-1.5 h-11 px-5 rounded-full bg-ink text-bg text-[15px] font-medium cursor-pointer"
            >
              {last ? "Selesai" : "Lanjut"}
              {last ? null : (
                <ChevronRight size={16} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
