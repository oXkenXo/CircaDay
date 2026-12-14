"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface TrendPoint {
  date: string;
  label: string;
  avgEnergy: number;
  sleepReadiness: number;
}

/**
 * Grafik tren energi di /history (dimuat lazy via next/dynamic, FRONTEND.md 8.5 & 16).
 * Warna hanya token ink + area tipis cell-cukup 20%, garis bantu 40 & 70 border, font sumbu >= 14px.
 */
export function TrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <div
      className="w-full h-[240px]"
      role="img"
      aria-label="Grafik tren rata-rata energi harian"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 12, right: 12, left: -14, bottom: 0 }}
        >
          <CartesianGrid
            stroke="var(--border)"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={{ fill: "var(--ink-2)", fontSize: 14 }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 25, 40, 70, 100]}
            tick={{ fill: "var(--ink-2)", fontSize: 14 }}
            axisLine={false}
            tickLine={false}
          />
          <ReferenceLine
            y={70}
            stroke="var(--border)"
            strokeDasharray="4 4"
          />
          <ReferenceLine
            y={40}
            stroke="var(--border)"
            strokeDasharray="4 4"
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--border)",
              borderRadius: 12,
              color: "var(--ink)",
              fontSize: 14,
            }}
            formatter={(val) => [
              `${Math.round(Number(val))}%`,
              "Rata-rata energi",
            ]}
          />
          <Area
            type="monotone"
            dataKey="avgEnergy"
            stroke="var(--ink)"
            strokeWidth={2}
            fill="var(--cell-cukup)"
            fillOpacity={0.22}
            dot={{ r: 4, fill: "var(--ink)", strokeWidth: 0 }}
            activeDot={{ r: 6, fill: "var(--ink)" }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
