import type { ReactNode } from "react";

export type ChipKind = "confirmed" | "review" | "corrected" | "missing" | "neutral";

export default function StatusChip({ kind, children }: { kind: ChipKind; children: ReactNode }) {
  return <span className={`chip chip-${kind}`}>{children}</span>;
}
