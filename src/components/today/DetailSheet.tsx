"use client";

import { Sheet } from "@/components/ui/Sheet";
import { WhyButton } from "@/components/ui/WhyButton";
import type { EngineResult } from "@/lib/engine/engine";
import {
  formatHour,
  formatMg,
  formatPct,
  topRowDrains,
  ZONE_LABEL,
} from "@/lib/format";

interface DetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  result: EngineResult;
  bedTime: number;
  screenOffTime: number;
  /** FR-46: field yang belum diisi pengguna — mesin memakai nilai netral yang disebut di sini. */
  neutralNotes?: string[];
}

export function DetailSheet({
  open,
  onOpenChange,
  result,
  bedTime,
  screenOffTime,
  neutralNotes = [],
}: DetailSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Detail baterai hari ini"
      description="Ringkasan angka dan rincian faktor penguras per jam."
      maxWidthClass="sm:max-w-[680px]"
    >
      <div className="flex flex-col gap-5">
        {neutralNotes.length > 0 ? (
          <p className="text-[14px] text-ink-2 rounded-[4px] bg-band border border-border px-3.5 py-2.5">
            Nilai netral yang dipakai mesin untuk field yang belum kamu isi:{" "}
            {neutralNotes.join("; ")}.
          </p>
        ) : null}

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-border tabular">
          <div>
            <dt className="text-[14px] text-ink-2">Siap tidur nyenyak</dt>
            <dd className="text-[22px] font-display font-bold text-ink">
              {Math.round(result.sleepReadiness)}
              <span className="text-[14px] font-normal text-ink-2">/100</span>
            </dd>
          </div>
          <div>
            <dt className="text-[14px] text-ink-2">Batas kopi</dt>
            <dd className="text-[22px] font-display font-bold text-ink">
              {formatHour(result.caffeineCutoff)}
            </dd>
          </div>
          <div>
            <dt className="text-[14px] text-ink-2">Kafein saat tidur</dt>
            <dd className="text-[22px] font-display font-bold text-ink">
              {formatMg(result.caffeineAtBed)}
            </dd>
          </div>
          <div>
            <dt className="text-[14px] text-ink-2">Rata-rata energi</dt>
            <dd className="text-[22px] font-display font-bold text-ink">
              {formatPct(result.avgEnergy)}
            </dd>
          </div>
        </dl>

        <p className="text-[14px] text-ink-2">
          Penalti layar malam:{" "}
          <strong className="font-medium text-ink tabular">
            −{Math.round(result.screenPenalty)} poin
          </strong>{" "}
          (HP off {formatHour(screenOffTime)}, target tidur {formatHour(bedTime)}).
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[14px]">
            <thead>
              <tr className="border-b border-border text-ink-2">
                <th className="py-2 pr-3 font-medium">Jam</th>
                <th className="py-2 px-3 font-medium text-right">Energi</th>
                <th className="py-2 px-3 font-medium">Zona</th>
                <th className="py-2 px-3 font-medium text-right">
                  <span className="inline-flex items-center gap-1">
                    Kafein
                    <WhyButton factor="kafein" />
                  </span>
                </th>
                <th className="py-2 pl-3 font-medium">Yang menguras energimu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border tabular">
              {result.rows.map((row) => {
                const drains = topRowDrains(row);
                return (
                  <tr key={row.h}>
                    <td className="py-2.5 pr-3 text-ink whitespace-nowrap">
                      {formatHour(row.clock)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-ink">
                      {formatPct(row.energy, 1)}
                    </td>
                    <td className="py-2.5 px-3 text-ink whitespace-nowrap">
                      {row.phase === "sleep" ? "Tidur" : ZONE_LABEL[row.zone]}
                    </td>
                    <td className="py-2.5 px-3 text-right text-ink-2 whitespace-nowrap">
                      {formatMg(row.caffeineMg)}
                    </td>
                    <td className="py-2.5 pl-3 text-ink-2">
                      <span className="inline-flex flex-wrap items-center gap-1.5">
                        {row.phase === "sleep"
                          ? `Pemulihan tidur +${Math.round(row.boost)}`
                          : drains.length > 0
                            ? drains
                                .map((d) => `${d.label} −${d.value.toFixed(1).replace(".", ",")}`)
                                .join(", ")
                            : "Ringan"}
                        {row.phase === "awake" && row.factors ? (
                          <WhyButton
                            factor={
                              row.factors.lelah >= row.factors.layar &&
                              row.factors.lelah >= row.factors.bising &&
                              row.factors.lelah > 0
                                ? "kelelahan"
                                : row.factors.bising > row.factors.layar &&
                                    row.factors.bising > 0
                                  ? "bising"
                                  : "layar"
                            }
                            label="penguras terbesar"
                          />
                        ) : null}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </Sheet>
  );
}
