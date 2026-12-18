import { Stage } from "@/components/ui/Stage";

/**
 * Skeleton 24 sel redup di atas Panggung (DESIGN 4.2 radius tegas 4px & G7):
 * Mencegah panggung kosong saat memuat atau transisi Suspense.
 */
export function StageLoadingSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1200px] min-h-[82svh] px-4 md:px-6 lg:px-8 pt-6 lg:pt-8 pb-16 flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="h-9 w-56 rounded-[4px] bg-band" />
        <div className="h-5 w-96 max-w-full rounded-[4px] bg-band" />
      </div>

      <Stage ariaLabel="Memuat panggung baterai" withGrid>
        <div className="col-span-4 md:col-span-5 lg:col-span-8 flex flex-col gap-3">
          <div className="h-4 w-48 rounded-[4px] bg-stage-line/60" />
          <div className="h-16 md:h-24 w-44 rounded-[4px] bg-stage-line/50" />
          <div className="h-4 w-72 max-w-full rounded-[4px] bg-stage-line/40" />
        </div>
        <div className="hidden md:flex md:col-span-3 lg:col-span-4 items-end justify-end">
          <div className="h-28 w-20 rounded-[16px] bg-stage-line/40" />
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <div
            aria-hidden="true"
            className="h-[80px] md:h-[112px] rounded-[18px] bg-stage-well border-2 border-stage-line p-2 flex items-center gap-[3px]"
          >
            {Array.from({ length: 24 }, (_, idx) => (
              <span
                key={idx}
                className="flex-1 h-full rounded-[6px] bg-stage-line/35"
              />
            ))}
          </div>
        </div>
      </Stage>
    </div>
  );
}
