import { ViewTransition } from "react";
import { StageLoadingSkeleton } from "@/components/shell/StageLoadingSkeleton";

export default function HariIniLoading() {
  return (
    <ViewTransition exit="vt-skeleton-out" default="none">
      <StageLoadingSkeleton />
    </ViewTransition>
  );
}
