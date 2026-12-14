import { Panel } from "@/components/ui/Panel";
import { DEFAULT_RECOVERY_PROTOCOLS } from "@/lib/cms/fallback";
import { DEFAULT_CONSTANTS } from "@/lib/engine/engine";

function scaleToCells(value: number, maxRef: number): number {
  return Math.min(4, Math.max(1, Math.round((value / maxRef) * 4)));
}

interface FactorRow {
  name: string;
  desc: string;
  level: number;
  side: "drain" | "fill";
  dashed?: boolean;
  note?: string;
}

/**
 * Bagian 3 Landing: Diagram Neraca Energi divergen dari sumbu nol tengah (FRONTEND.md 8.0 & DESIGN.md 12).
 * Semua besaran batang dihitung langsung dari `DEFAULT_CONSTANTS` (bukan karangan).
 */
export function EnergyBalance() {
  const c = DEFAULT_CONSTANTS;
  const avgRecoveryBoost =
    DEFAULT_RECOVERY_PROTOCOLS.reduce((sum, p) => sum + p.energy_boost, 0) /
    DEFAULT_RECOVERY_PROTOCOLS.length;

  const rows: FactorRow[] = [
    {
      name: "Kurang tidur",
      desc: "Setiap jam kurang dari target langsung menurunkan daya awal baterai sejak bangun.",
      level: scaleToCells(c.k_tidur * 3, 30),
      side: "drain",
    },
    {
      name: "Layar sampai larut",
      desc: "Durasi layar panjang menguras pelan tiap jam dan menekan kesiapan tidur di malam hari.",
      level: scaleToCells(
        c.w_layar * c.I_layar.tinggi * 10 + c.P_layar_0 / 2,
        30,
      ),
      side: "drain",
    },
    {
      name: "Tugas berat",
      desc: "Pekerjaan dengan beban fokus tinggi mengambil daya lebih besar dibanding tugas ringan.",
      level: scaleToCells(c.w_tugas.heavy * 2, 20),
      side: "drain",
    },
    {
      name: "Ruangan bising",
      desc: "Suara latar yang keras menambah beban kognitif pada jam saat kamu bekerja.",
      level: scaleToCells(c.P_bising.Bising * c.dur_bising, 18),
      side: "drain",
    },
    {
      name: "Tidur cukup",
      desc: "Memenuhi target tidur membuat pagi dimulai dari daya penuh tanpa utang energi.",
      level: scaleToCells(c.R_tidur * 8, 100),
      side: "fill",
    },
    {
      name: "Tidur siang",
      desc: "Istirahat pendek di tengah hari meredam penurunan alami di sore hari.",
      level: scaleToCells(c.R_nap_max, 24),
      side: "fill",
    },
    {
      name: "Sesi pemulihan 30 detik",
      desc: "Peregangan leher, senam mata, atau napas kotak memberi dorongan daya singkat.",
      level: scaleToCells(avgRecoveryBoost, 40),
      side: "fill",
    },
    {
      name: "Kopi (sementara)",
      desc: "Menahan kantuk dalam waktu dekat, tetapi sisa kafein di malam hari mengganggu tidur.",
      level: scaleToCells(c.cap_kafein * 3, 24),
      side: "fill",
      dashed: true,
      note: "naik, lalu turun lagi",
    },
  ];

  return (
    <Panel motif="grid-corner">
      <div className="flex flex-col gap-4">
        {/* Kepala sumbu neraca */}
        <div className="grid grid-cols-2 items-center pb-3 border-b border-border text-[14px] font-medium">
          <span className="text-right pr-3 sm:pr-4 text-accent-text">
            ← Menguras energi
          </span>
          <span className="text-left pl-3 sm:pl-4 border-l border-border text-ink">
            Mengisi energi →
          </span>
        </div>

        {/* Baris neraca divergen dengan sumbu nol tegak utuh */}
        <ul className="divide-y divide-border">
          {rows.map((item) => (
            <li key={item.name} className="py-4 first:pt-1 last:pb-1">
              {/* Desktop/Tablet: sumbu nol di tengah membentang utuh */}
              <div className="hidden sm:grid grid-cols-2 items-start">
                <div className="pr-4 flex flex-col items-end gap-1.5 min-w-0">
                  {item.side === "drain" ? (
                    <>
                      <div className="flex items-center justify-end gap-2.5">
                        <span className="text-[17px] font-medium text-ink text-right">
                          {item.name}
                        </span>
                        <span
                          className="inline-flex items-center gap-1 shrink-0"
                          aria-label={`Menguras ${item.level} dari 4`}
                        >
                          {Array.from({ length: item.level }, (_, idx) => (
                            <span
                              key={idx}
                              aria-hidden="true"
                              className="w-5 h-7 rounded-[4px] bg-cell-habis border border-accent-text/30"
                            />
                          ))}
                        </span>
                      </div>
                      <p className="text-[15px] text-ink-2 text-right leading-[1.55] max-w-[36ch]">
                        {item.desc}
                      </p>
                    </>
                  ) : item.note ? (
                    <span className="text-[14px] text-ink-2 pt-1 text-right">
                      {item.note}
                    </span>
                  ) : null}
                </div>

                <div className="pl-4 border-l border-border flex flex-col items-start gap-1.5 min-w-0">
                  {item.side === "fill" ? (
                    <>
                      <div className="flex items-center justify-start gap-2.5">
                        <span
                          className="inline-flex items-center gap-1 shrink-0"
                          aria-label={`Mengisi ${item.level} dari 4`}
                        >
                          {Array.from({ length: item.level }, (_, idx) => (
                            <span
                              key={idx}
                              aria-hidden="true"
                              className={`w-5 h-7 rounded-[4px] ${
                                item.dashed
                                  ? "bg-cell-cukup/50 border-[1.5px] border-dashed border-ink"
                                  : "bg-cell-segar border border-ink/20"
                              }`}
                            />
                          ))}
                        </span>
                        <span className="text-[17px] font-medium text-ink">
                          {item.name}
                        </span>
                      </div>
                      <p className="text-[15px] text-ink-2 leading-[1.55] max-w-[36ch]">
                        {item.desc}
                      </p>
                    </>
                  ) : null}
                </div>
              </div>

              {/* Mobile: nama faktor di atas batang divergen, tetap bebas overflow di 360px */}
              <div className="sm:hidden flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[16px] font-medium text-ink">
                    {item.name}
                  </span>
                  {item.note ? (
                    <span className="text-[14px] text-ink-2">{item.note}</span>
                  ) : null}
                </div>
                <div className="grid grid-cols-2 items-center">
                  <div className="pr-3 flex justify-end">
                    {item.side === "drain" ? (
                      <span
                        className="inline-flex items-center gap-1"
                        aria-label={`Menguras ${item.level} dari 4`}
                      >
                        {Array.from({ length: item.level }, (_, idx) => (
                          <span
                            key={idx}
                            aria-hidden="true"
                            className="w-4 h-6 rounded-[4px] bg-cell-habis border border-accent-text/30"
                          />
                        ))}
                      </span>
                    ) : null}
                  </div>
                  <div className="pl-3 border-l border-border flex justify-start">
                    {item.side === "fill" ? (
                      <span
                        className="inline-flex items-center gap-1"
                        aria-label={`Mengisi ${item.level} dari 4`}
                      >
                        {Array.from({ length: item.level }, (_, idx) => (
                          <span
                            key={idx}
                            aria-hidden="true"
                            className={`w-4 h-6 rounded-[4px] ${
                              item.dashed
                                ? "bg-cell-cukup/50 border-[1.5px] border-dashed border-ink"
                                : "bg-cell-segar border border-ink/20"
                            }`}
                          />
                        ))}
                      </span>
                    ) : null}
                  </div>
                </div>
                <p className="text-[15px] text-ink-2 leading-[1.55]">
                  {item.desc}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}
