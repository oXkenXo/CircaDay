/**
 * Lanskap bukit 3 lapis satu hue (DESIGN.md 4.2 no. 2).
 * Dipakai di dasar /auth, halaman 404 (not-found.tsx), dan penutup landing (/).
 */
export function LandscapeBackdrop({
  position = "fixed",
}: {
  position?: "fixed" | "absolute";
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none ${position} inset-x-0 bottom-0 z-0 overflow-hidden`}
    >
      <svg
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        className="w-full h-[140px] sm:h-[190px] block"
      >
        <path
          d="M0,120 C240,50 480,150 760,95 C1020,45 1240,120 1440,80 L1440,220 L0,220 Z"
          fill="var(--cell-lelah)"
        />
        <path
          d="M0,155 C300,105 560,185 880,130 C1140,85 1300,150 1440,125 L1440,220 L0,220 Z"
          fill="var(--cell-cukup)"
        />
        <path
          d="M0,185 C280,155 640,205 980,165 C1200,140 1340,175 1440,160 L1440,220 L0,220 Z"
          fill="var(--cell-segar)"
        />
      </svg>
    </div>
  );
}
