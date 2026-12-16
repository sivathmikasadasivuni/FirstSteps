import type { Pack, Product, ReviewStatus } from "./types";

export function getPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object") return (acc as Record<string, unknown>)[key];
    return undefined;
  }, obj);
}

export const isEmpty = (v: unknown) =>
  v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0);

export const show = (v: unknown, fallback = "—"): string => {
  if (isEmpty(v)) return fallback;
  if (Array.isArray(v)) return v.join(", ");
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return String(v);
};

export const normalize = (v: unknown) => (v === undefined || v === "" ? null : v);
export const sameValue = (a: unknown, b: unknown) => JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));

export function statusKind(s: ReviewStatus): "confirmed" | "review" | "corrected" {
  if (s === "CONFIRMED") return "confirmed";
  if (s === "MANUALLY_CORRECTED") return "corrected";
  return "review";
}
export const statusLabel = (s: ReviewStatus) =>
  s === "CONFIRMED" ? "Confirmed" : s === "MANUALLY_CORRECTED" ? "Corrected" : "Needs review";

export function humanizePath(path: string): string {
  const map: Record<string, string> = {
    aop: "AOP",
    gsm: "GSM",
    yarn_dyed: "Yarn-dyed",
    fabric: "Fabric",
    construction: "Construction",
    embellishments: "Embellishments",
  };
  return path
    .split(".")
    .map((p) => map[p] ?? p.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()))
    .join(" · ");
}

function normScore(c: number): number {
  return Math.max(0, Math.min(1, c > 1 ? c / 100 : c));
}

/** Uses the API's `confidence` if it ever supplies one, otherwise completeness from missing fields. */
export function productScore(p: Product): { value: number; label: string } {
  if (typeof p.confidence === "number") return { value: normScore(p.confidence), label: "Confidence" };
  return { value: Math.max(0, 1 - p.missing_fields.length / 10), label: "Completeness" };
}
export function packScore(p: Pack): { value: number; label: string } {
  if (typeof p.confidence === "number") return { value: normScore(p.confidence), label: "Confidence" };
  return { value: Math.max(0, 1 - p.missing_fields.length / 4), label: "Completeness" };
}

export const fmtBytes = (n: number) =>
  n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`;

export const colourway = (p: Product): string =>
  show(p.fabric.aop.ground_colour !== null && p.fabric.aop.ground_colour !== undefined && p.fabric.aop.ground_colour !== ""
    ? p.fabric.aop.ground_colour
    : p.fabric.yarn_dyed.yarn_colours, "—");
