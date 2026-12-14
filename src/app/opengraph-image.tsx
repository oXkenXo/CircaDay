import { ImageResponse } from "next/og";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import { simulate } from "@/lib/engine/engine";

export const alt = "CircaDay — Simulator baterai energi 24 jam";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const CELL_COLOR: Record<string, string> = {
  Puncak: "#3E9A74",
  Stabil: "#7CC0A0",
  Rendah: "#C4E3D3",
  Kritis: "#F6C9BC",
  Tidur: "#E3EAF3",
};

export default function OpenGraphImage() {
  const sim = simulate(DEFAULT_SCENARIOS[0].payload);

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          backgroundColor: "#E7F0EC",
          color: "#1F2E29",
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
              border: "3px solid #1F2E29",
              backgroundColor: "#FFFFFF",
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
                backgroundColor: "#3E9A74",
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
          <div style={{ fontSize: "24px", color: "#546962" }}>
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
              border: "3px solid #1F2E29",
              backgroundColor: "#FFFFFF",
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
              backgroundColor: "#1F2E29",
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
