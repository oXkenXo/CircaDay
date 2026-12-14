import { Stage } from "@/components/ui/Stage";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import { type HourRow, simulate } from "@/lib/engine/engine";
import { formatHour } from "@/lib/format";

function stageCellFillVar(row: HourRow): string {
  if (row.phase === "sleep") return "var(--stage-tidur)";
  switch (row.zone) {
    case "Puncak":
      return "var(--stage-segar)";
    case "Stabil":
      return "var(--stage-cukup)";
    case "Rendah":
      return "var(--stage-lelah)";
    case "Kritis":
      return "var(--accent)";
  }
}

const ZONE_RANGES = [
  {
    label: "Segar",
    range: "70–100",
    swatchClass: "bg-stage-segar",
    marker: null,
  },
  {
    label: "Cukup",
    range: "45–69",
    swatchClass: "bg-stage-cukup",
    marker: null,
  },
  {
    label: "Mulai lelah",
    range: "20–44",
    swatchClass: "bg-stage-lelah",
    marker: "dash" as const,
  },
  {
    label: "Kehabisan",
    range: "0–19",
    swatchClass: "bg-accent",
    marker: "diamond" as const,
  },
  {
    label: "Tidur",
    range: "Mengisi ulang",
    swatchClass: "bg-stage-tidur cell-sleep-pattern",
    marker: null,
  },
];

/**
 * Bagian 2 Landing: Baterai 24 sel beranotasi di atas Panggung gelap (`stage-annotated`, DESIGN 12 & FRONTEND 8.0).
 * Garis anotasi rambut 1px + titik 4px + label 15px bergantian atas/bawah tanpa bertabrakan.
 */
export function AnnotatedBattery() {
  const preset = DEFAULT_SCENARIOS[0].payload;
  const result = simulate(preset);

  const cellW = 36;
  const gap = 4;
  const padX = 24;
  const batteryX = padX;
  const batteryY = 86;
  const batteryH = 112;
  const innerPad = 7;
  const totalCellsW = 24 * cellW + 23 * gap;
  const batteryW = totalCellsW + innerPad * 2;
  const viewW = batteryW + padX * 2 + 16;
  const viewH = 290;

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
      swatch: "bg-stage-segar",
    },
    {
      label: "Warna = sisa energi",
      desc: "Hijau terang berarti penuh; merah pekat berarti mulai kehabisan.",
      swatch: "bg-stage-cukup",
    },
    {
      label: `Batas kopi (${formatHour(result.caffeineCutoff)})`,
      desc: "Kopi setelah jam ini masih tersisa di tubuh saat waktu tidur.",
      swatch: "bg-stage-lelah",
    },
    {
      label: `HP off (${formatHour(preset.screenOffTime)})`,
      desc: "Waktu terakhir melihat layar sebelum tidur.",
      swatch: "bg-accent",
    },
    {
      label: `Waktu tidur (${formatHour(preset.bedTime)})`,
      desc: "Titik energi akhir hari dan penilaian kesiapan tidur.",
      swatch: "bg-on-stage",
    },
    {
      label: "Sel tidur mengisi ulang",
      desc: "Bagian berarsir menandai jam tidur yang memulihkan baterai.",
      swatch: "bg-stage-tidur cell-sleep-pattern",
    },
  ];

  return (
    <Stage ariaLabel="Anatomi baterai 24 sel" motif="none">
      <div className="flex flex-col gap-6">
        {/* Desktop & Tablet: SVG teknis tajam di atas panggung */}
        <div className="hidden md:block">
          <svg
            viewBox={`0 0 ${viewW} ${viewH}`}
            role="img"
            aria-label="Diagram baterai 24 sel dengan penjelasan satu sel sama dengan satu jam, warna sisa energi, batas kopi, HP off, waktu tidur, dan sel tidur yang mengisi ulang."
            className="w-full h-auto block"
          >
            {/* Pola garis arsir untuk sel tidur & pola titik bit halus */}
            <defs>
              <pattern
                id="annot-sleep-stripe"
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
                  strokeWidth="2"
                />
              </pattern>
              <pattern
                id="annot-led-grid"
                width="6"
                height="6"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 6 0 L 0 0 0 6"
                  fill="none"
                  stroke="var(--stage)"
                  strokeOpacity="0.34"
                  strokeWidth="1.2"
                />
              </pattern>
            </defs>

            {/* Anotasi atas (3 titik tersebar tanpa tabrakan) */}
            {/* 1. Satu sel = satu jam */}
            <line
              x1={cellCenterX(0)}
              y1={batteryY + 12}
              x2={cellCenterX(0)}
              y2={32}
              stroke="var(--on-stage-2)"
              strokeWidth="1"
            />
            <circle cx={cellCenterX(0)} cy={batteryY + 12} r="3" fill="var(--on-stage)" />
            <text
              x={cellCenterX(0)}
              y={20}
              fill="var(--on-stage)"
              fontSize="15"
              fontWeight="500"
              textAnchor="start"
            >
              Satu sel = satu jam
            </text>

            {/* 2. Warna = sisa energi */}
            <line
              x1={cellCenterX(8)}
              y1={batteryY + 12}
              x2={cellCenterX(8)}
              y2={32}
              stroke="var(--on-stage-2)"
              strokeWidth="1"
            />
            <circle cx={cellCenterX(8)} cy={batteryY + 12} r="3" fill="var(--on-stage)" />
            <text
              x={cellCenterX(8)}
              y={20}
              fill="var(--on-stage)"
              fontSize="15"
              fontWeight="500"
              textAnchor="middle"
            >
              Warna = sisa energi
            </text>

            {/* 3. Sel tidur mengisi ulang */}
            <line
              x1={cellCenterX(sleepIdx)}
              y1={batteryY + 12}
              x2={cellCenterX(sleepIdx)}
              y2={32}
              stroke="var(--on-stage-2)"
              strokeWidth="1"
            />
            <circle cx={cellCenterX(sleepIdx)} cy={batteryY + 12} r="3" fill="var(--on-stage)" />
            <text
              x={cellCenterX(sleepIdx)}
              y={20}
              fill="var(--on-stage)"
              fontSize="15"
              fontWeight="500"
              textAnchor="end"
            >
              Sel tidur mengisi ulang
            </text>

            {/* Wadah baterai panggung */}
            <rect
              x={batteryX}
              y={batteryY}
              width={batteryW}
              height={batteryH}
              rx="14"
              fill="var(--stage-well)"
              stroke="var(--on-stage-2)"
              strokeWidth="2"
            />
            {/* Kutub baterai */}
            <rect
              x={batteryX + batteryW + 1}
              y={batteryY + 34}
              width="9"
              height="44"
              rx="4"
              fill="var(--on-stage-2)"
            />

            {/* 24 sel + overlay matriks bit LED */}
            {result.rows.map((row, idx) => {
              const rx = batteryX + innerPad + idx * (cellW + gap);
              const ry = batteryY + innerPad;
              const rh = batteryH - innerPad * 2;
              return (
                <g key={row.h}>
                  <rect
                    x={rx}
                    y={ry}
                    width={cellW}
                    height={rh}
                    rx="5"
                    fill={stageCellFillVar(row)}
                  />
                  {row.phase === "sleep" ? (
                    <rect
                      x={rx}
                      y={ry}
                      width={cellW}
                      height={rh}
                      rx="5"
                      fill="url(#annot-sleep-stripe)"
                    />
                  ) : (
                    <rect
                      x={rx}
                      y={ry}
                      width={cellW}
                      height={rh}
                      rx="5"
                      fill="url(#annot-led-grid)"
                    />
                  )}
                  {row.phase !== "sleep" && row.zone === "Kritis" ? (
                    <rect
                      x={rx + cellW / 2 - 2.5}
                      y={ry + rh - 12}
                      width="5"
                      height="5"
                      transform={`rotate(45 ${rx + cellW / 2} ${ry + rh - 9.5})`}
                      fill="var(--on-stage)"
                      opacity="0.9"
                    />
                  ) : null}
                </g>
              );
            })}

            {/* Anotasi bawah (3 titik berjarak lega) */}
            {/* 4. Batas kopi */}
            <line
              x1={cellCenterX(cutoffIdx)}
              y1={batteryY + batteryH - 10}
              x2={cellCenterX(cutoffIdx)}
              y2={256}
              stroke="var(--on-stage-2)"
              strokeWidth="1"
            />
            <circle cx={cellCenterX(cutoffIdx)} cy={batteryY + batteryH - 10} r="3" fill="var(--on-stage)" />
            <text
              x={cellCenterX(cutoffIdx) - 8}
              y={274}
              fill="var(--on-stage)"
              fontSize="15"
              fontWeight="500"
              textAnchor="end"
            >
              Batas kopi ({formatHour(result.caffeineCutoff)})
            </text>

            {/* 5. HP off */}
            <line
              x1={cellCenterX(screenOffIdx)}
              y1={batteryY + batteryH - 10}
              x2={cellCenterX(screenOffIdx)}
              y2={228}
              stroke="var(--on-stage-2)"
              strokeWidth="1"
            />
            <circle cx={cellCenterX(screenOffIdx)} cy={batteryY + batteryH - 10} r="3" fill="var(--accent)" />
            <text
              x={cellCenterX(screenOffIdx) - 10}
              y={244}
              fill="var(--on-stage)"
              fontSize="15"
              fontWeight="500"
              textAnchor="end"
            >
              HP off ({formatHour(preset.screenOffTime)})
            </text>

            {/* 6. Waktu tidur */}
            <line
              x1={cellCenterX(bedIdx)}
              y1={batteryY + batteryH - 10}
              x2={cellCenterX(bedIdx)}
              y2={256}
              stroke="var(--on-stage-2)"
              strokeWidth="1"
            />
            <circle cx={cellCenterX(bedIdx)} cy={batteryY + batteryH - 10} r="3" fill="var(--on-stage)" />
            <text
              x={cellCenterX(bedIdx) + 10}
              y={274}
              fill="var(--on-stage)"
              fontSize="15"
              fontWeight="500"
              textAnchor="start"
            >
              Waktu tidur ({formatHour(preset.bedTime)})
            </text>
          </svg>
        </div>

        {/* Mobile: baterai horizontal ringkas + daftar penjelasan */}
        <div className="md:hidden flex flex-col gap-5">
          <div className="flex items-center" aria-hidden="true">
            <div className="flex-1 h-16 rounded-[12px] bg-stage-well border-[1.5px] border-on-stage-2 p-1.5 flex gap-[2px]">
              {result.rows.map((row) => (
                <span
                  key={row.h}
                  className={`flex-1 h-full rounded-[3px] ${
                    row.phase === "sleep" ? "cell-sleep-pattern" : ""
                  }`}
                  style={{ backgroundColor: stageCellFillVar(row) }}
                />
              ))}
            </div>
            <span className="w-1.5 h-7 bg-on-stage-2 rounded-r-[3px] shrink-0" />
          </div>

          <ul className="flex flex-col gap-3">
            {mobileAnnotations.map((item) => (
              <li key={item.label} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className={`mt-1.5 w-3.5 h-3.5 rounded-[3px] shrink-0 border border-stage-line ${item.swatch}`}
                />
                <div>
                  <p className="text-[15px] font-medium text-on-stage">
                    {item.label}
                  </p>
                  <p className="text-[14px] text-on-stage-2">{item.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Legenda zona lengkap dengan rentang angka & pembeda buta warna */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-4 border-t border-stage-line text-[14px] text-on-stage-2 tabular">
          {ZONE_RANGES.map((z) => (
            <span key={z.label} className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`relative w-3.5 h-3.5 rounded-[3px] border border-stage-line inline-flex items-center justify-center ${z.swatchClass}`}
              >
                {z.marker === "dash" ? (
                  <span className="w-2 h-[1.5px] rounded-full bg-on-stage/85" />
                ) : z.marker === "diamond" ? (
                  <span className="w-[5px] h-[5px] rotate-45 bg-on-stage" />
                ) : null}
              </span>
              <span className="font-medium text-on-stage">{z.label}</span>
              <span>{z.range}</span>
            </span>
          ))}
        </div>
      </div>
    </Stage>
  );
}
