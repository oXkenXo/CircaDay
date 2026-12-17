import { ImageResponse } from "next/og";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import { simulate } from "@/lib/engine/engine";

export const alt = "CircaDay — Simulator baterai energi 24 jam";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const CELL_COLOR: Record<string, string> = {
  Puncak: "#5CCB98",
  Stabil: "#3A8C6B",
  Rendah: "#2B5546",
  Kritis: "#DC3C44",
  Tidur: "#1F2B33",
};

export default function OpenGraphImage() {
  const sim = simulate(DEFAULT_SCENARIOS[0].payload);

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          backgroundColor: "#141A1C",
          color: "#EEF4F1",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "44px",
              height: "58px",
              borderRadius: "10px",
              border: "3px solid #EEF4F1",
              backgroundColor: "#18231F",
              display: "flex",
              alignItems: "flex-end",
              padding: "4px",
            }}
          >
            <div
              style={{
                width: "100%",
                height: "75%",
                borderRadius: "5px",
                backgroundColor: "#5CCB98",
              }}
            />
          </div>
          <div style={{ fontSize: "34px", fontWeight: 700, letterSpacing: "-0.02em" }}>
            CircaDay
          </div>
        </div>

        {/* Title */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px", maxWidth: "920px" }}>
          <div
            style={{
              fontSize: "58px",
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.025em",
            }}
          >
            Lihat kapan energimu habis, sebelum benar-benar habis.
          </div>
          <div style={{ fontSize: "24px", color: "#A9BAB3" }}>
            Simulator baterai energi 24 jam dari tidur, kopi, layar, dan tugas.
          </div>
        </div>

        {/* 24-cell battery bar */}
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              flex: 1,
              height: "84px",
              borderRadius: "16px",
              border: "3px solid #34453E",
              backgroundColor: "#111916",
              padding: "8px",
              gap: "4px",
            }}
          >
            {sim.rows.map((row) => (
              <div
                key={row.h}
                style={{
                  flex: 1,
                  height: "100%",
                  borderRadius: "6px",
                  backgroundColor:
                    row.phase === "sleep"
                      ? CELL_COLOR.Tidur
                      : CELL_COLOR[row.zone],
                }}
              />
            ))}
          </div>
          <div
            style={{
              width: "12px",
              height: "36px",
              backgroundColor: "#34453E",
              borderTopRightRadius: "6px",
              borderBottomRightRadius: "6px",
            }}
          />
        </div>
      </div>
    ),
    { ...size },
  );
}
