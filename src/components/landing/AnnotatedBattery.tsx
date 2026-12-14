import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import { type HourRow, simulate } from "@/lib/engine/engine";
import { formatHour } from "@/lib/format";

function cellFillVar(row: HourRow): string {
  if (row.phase === "sleep") return "var(--cell-tidur)";
  switch (row.zone) {
    case "Puncak":
      return "var(--cell-segar)";
    case "Stabil":
      return "var(--cell-cukup)";
    case "Rendah":
      return "var(--cell-lelah)";
    case "Kritis":
      return "var(--cell-habis)";
  }
}

const ZONE_RANGES = [
  { label: "Segar", range: "70–100", bg: "bg-cell-segar" },
  { label: "Cukup", range: "45–69", bg: "bg-cell-cukup" },
  { label: "Mulai lelah", range: "20–44", bg: "bg-cell-lelah" },
  { label: "Kehabisan", range: "0–19", bg: "bg-cell-habis" },
  { label: "Tidur", range: "Mengisi ulang", bg: "bg-cell-tidur" },
];

/**
 * Baterai 24 sel beranotasi statis (FRONTEND.md 8.0 Bagian 2).
 * Gaya manual teknis Braun/NASA: garis 1px ink, ujung titik 4px, label 15px ink.
 */
export function AnnotatedBattery() {
  const preset = DEFAULT_SCENARIOS[0].payload;
  const result = simulate(preset);

  const cellW = 34;
  const gap = 4;
  const padX = 28;
  const batteryX = padX;
  const batteryY = 92;
  const batteryH = 88;
  const innerPad = 6;
  const totalCellsW = 24 * cellW + 23 * gap;
  const batteryW = totalCellsW + innerPad * 2;
  const viewW = batteryW + padX * 2 + 16;
  const viewH = 266;

  const cellCenterX = (idx: number) =>
    batteryX + innerPad + idx * (cellW + gap) + cellW / 2;

  const findIndexForHour = (target: number) => {
    const idx = result.rows.findIndex(
      (r) => Math.floor(r.clock) === Math.floor(target),
    );
    return idx >= 0 ? idx : 0;
  };

  const cutoffIdx = findIndexForHour(result.caffeineCutoff);
  const screenOffIdx = findIndexForHour(preset.screenOffTime);
  const bedIdx = findIndexForHour(preset.bedTime);
  const sleepIdx = Math.min(23, bedIdx + 3);

  const mobileAnnotations = [
    {
      label: "Satu sel = satu jam",
      desc: "Setiap kotak mewakili satu jam sejak bangun sampai tidur.",
      swatch: "bg-cell-segar",
    },
    {
      label: "Warna = sisa energi",
      desc: "Hijau tua artinya masih penuh; merah muda artinya mulai habis.",
      swatch: "bg-cell-cukup",
    },
    {
      label: `Batas kopi (${formatHour(result.caffeineCutoff)})`,
      desc: "Kopi setelah jam ini masih tersisa di tubuh saat waktu tidur.",
      swatch: "bg-cell-lelah",
    },
    {
      label: `HP off (${formatHour(preset.screenOffTime)})`,
      desc: "Waktu terakhir melihat layar sebelum tidur.",
      swatch: "bg-cell-habis",
    },
    {
      label: `Waktu tidur (${formatHour(preset.bedTime)})`,
      desc: "Titik energi akhir hari dan penilaian kesiapan tidur.",
      swatch: "bg-ink",
    },
    {
      label: "Sel tidur mengisi ulang",
      desc: "Bagian biru abu menandai jam tidur yang memulihkan baterai.",
      swatch: "bg-cell-tidur",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Desktop: SVG teknis beranotasi penuh */}
      <div className="hidden md:block">
        <svg
          viewBox={`0 0 ${viewW} ${viewH}`}
          role="img"
          aria-label="Diagram baterai 24 sel dengan penjelasan satu sel sama dengan satu jam, warna sisa energi, batas kopi, HP off, waktu tidur, dan sel tidur yang mengisi ulang."
          className="w-full h-auto block"
        >
          {/* Anotasi atas */}
          {/* 1. Satu sel = satu jam */}
          <line
            x1={cellCenterX(0)}
            y1={batteryY + 10}
            x2={cellCenterX(0)}
            y2={34}
            stroke="var(--ink)"
            strokeWidth="1"
          />
          <circle cx={cellCenterX(0)} cy={batteryY + 10} r="2.5" fill="var(--ink)" />
          <text
            x={cellCenterX(0)}
            y={22}
            fill="var(--ink)"
            fontSize="15"
            fontWeight="500"
            textAnchor="start"
          >
            Satu sel = satu jam
          </text>

          {/* 2. Warna = sisa energi */}
          <line
            x1={cellCenterX(7)}
            y1={batteryY + 10}
            x2={cellCenterX(7)}
            y2={34}
            stroke="var(--ink)"
            strokeWidth="1"
          />
          <circle cx={cellCenterX(7)} cy={batteryY + 10} r="2.5" fill="var(--ink)" />
          <text
            x={cellCenterX(7)}
            y={22}
            fill="var(--ink)"
            fontSize="15"
            fontWeight="500"
            textAnchor="middle"
          >
            Warna = sisa energi
          </text>

          {/* 3. Sel tidur mengisi ulang */}
          <line
            x1={cellCenterX(sleepIdx)}
            y1={batteryY + 10}
            x2={cellCenterX(sleepIdx)}
            y2={34}
            stroke="var(--ink)"
            strokeWidth="1"
          />
          <circle cx={cellCenterX(sleepIdx)} cy={batteryY + 10} r="2.5" fill="var(--ink)" />
          <text
            x={cellCenterX(sleepIdx)}
            y={22}
            fill="var(--ink)"
            fontSize="15"
            fontWeight="500"
            textAnchor="end"
          >
            Sel tidur mengisi ulang
          </text>

          {/* Wadah baterai */}
          <rect
            x={batteryX}
            y={batteryY}
            width={batteryW}
            height={batteryH}
            rx="12"
            fill="var(--surface)"
            stroke="var(--ink)"
            strokeWidth="2"
          />
          {/* Kutub baterai */}
          <rect
            x={batteryX + batteryW}
            y={batteryY + 28}
            width="8"
            height="32"
            rx="4"
            fill="var(--ink)"
          />

          {/* 24 sel */}
          {result.rows.map((row, idx) => (
            <rect
              key={row.h}
              x={batteryX + innerPad + idx * (cellW + gap)}
              y={batteryY + innerPad}
              width={cellW}
              height={batteryH - innerPad * 2}
              rx="5"
              fill={cellFillVar(row)}
            />
          ))}

          {/* Anotasi bawah */}
          {/* 4. Batas kopi */}
          <line
            x1={cellCenterX(cutoffIdx)}
            y1={batteryY + batteryH - 8}
            x2={cellCenterX(cutoffIdx)}
            y2={232}
            stroke="var(--ink)"
            strokeWidth="1"
          />
          <circle
            cx={cellCenterX(cutoffIdx)}
            cy={batteryY + batteryH - 8}
            r="2.5"
            fill="var(--ink)"
          />
          <text
            x={cellCenterX(cutoffIdx)}
            y={252}
            fill="var(--ink)"
            fontSize="15"
            fontWeight="500"
            textAnchor="middle"
          >
            Batas kopi ({formatHour(result.caffeineCutoff)})
          </text>

          {/* 5. HP off */}
          <line
            x1={cellCenterX(screenOffIdx)}
            y1={batteryY + batteryH - 8}
            x2={cellCenterX(screenOffIdx)}
            y2={210}
            stroke="var(--ink)"
            strokeWidth="1"
          />
          <circle
            cx={cellCenterX(screenOffIdx)}
            cy={batteryY + batteryH - 8}
            r="2.5"
            fill="var(--ink)"
          />
          <text
            x={cellCenterX(screenOffIdx) - 10}
            y={226}
            fill="var(--ink)"
            fontSize="15"
            fontWeight="500"
            textAnchor="end"
          >
            HP off ({formatHour(preset.screenOffTime)})
          </text>

          {/* 6. Waktu tidur */}
          <line
            x1={cellCenterX(bedIdx)}
            y1={batteryY + batteryH - 8}
            x2={cellCenterX(bedIdx)}
            y2={236}
            stroke="var(--ink)"
            strokeWidth="1"
          />
          <circle
            cx={cellCenterX(bedIdx)}
            cy={batteryY + batteryH - 8}
            r="2.5"
            fill="var(--ink)"
          />
          <text
            x={cellCenterX(bedIdx) + 8}
            y={254}
            fill="var(--ink)"
            fontSize="15"
            fontWeight="500"
            textAnchor="start"
          >
            Waktu tidur ({formatHour(preset.bedTime)})
          </text>
        </svg>
      </div>

      {/* Mobile: baterai horizontal ringkas + daftar penjelasan di bawahnya */}
      <div className="md:hidden flex flex-col gap-5">
        <div className="flex items-center" aria-hidden="true">
          <div className="flex-1 h-14 rounded-[10px] bg-surface border-2 border-ink p-1 flex gap-[2px]">
            {result.rows.map((row) => (
              <span
                key={row.h}
                className="flex-1 h-full rounded-[3px]"
                style={{ backgroundColor: cellFillVar(row) }}
              />
            ))}
          </div>
          <span className="w-1.5 h-6 bg-ink rounded-r-[3px] shrink-0" />
        </div>

        <ul className="flex flex-col gap-3">
          {mobileAnnotations.map((item) => (
            <li key={item.label} className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className={`mt-1.5 w-3.5 h-3.5 rounded-[3px] shrink-0 border border-border ${item.swatch}`}
              />
              <div>
                <p className="text-[15px] font-medium text-ink">{item.label}</p>
                <p className="text-[14px] text-ink-2">{item.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Legenda zona lengkap dengan rentang angka */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-2 border-t border-border text-[14px] text-ink-2 tabular">
        {ZONE_RANGES.map((z) => (
          <span key={z.label} className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`w-3.5 h-3.5 rounded-[3px] border border-border ${z.bg}`}
            />
            <span className="font-medium text-ink">{z.label}</span>
            <span>{z.range}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
