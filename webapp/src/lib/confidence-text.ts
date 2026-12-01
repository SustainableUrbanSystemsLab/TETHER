// Plain-language interpretation of a row's match quality, composed from the
// structured signals (NOT parsed from the Python flag strings, so the two
// can never drift). The tier itself is computed in Python
// (matcher.signals.confidence_tier) — this file only explains it.

import type { PerTargetDetail } from "@/types";

export interface TierExplanation {
  headline: string;
  bullets: string[];
}

/** Concise headline + bullet points a non-statistician can scan quickly. */
export function tierExplanation(
  detail: PerTargetDetail,
  nFeatures: number,
  threshold: number
): TierExplanation {
  const {
    confidence,
    no_match,
    rejected,
    withheld,
    features_used,
    exact_on_observed,
    near_miss,
    repeats,
    mnn_confirmed,
    nndr,
  } = detail;

  if (no_match) {
    if (rejected) {
      return {
        headline: "No match reported — nearest row exceeded distance cutoff.",
        bullets: ["Nearest row diagnostics are shown below for review."],
      };
    }
    return {
      headline: "No match possible — no shared observed matching variables.",
      bullets: [],
    };
  }

  const bullets: string[] = [];

  if (withheld) {
    bullets.push(
      `Withheld from linked dataset (${confidence} is below your minimum); nearest row kept in detail file.`
    );
  }

  if (confidence === "Exact") {
    bullets.push(
      "Unique exact match on all matching variables; mutual nearest neighbor with no near misses."
    );
    return { headline: "Exact match", bullets };
  }

  if (confidence === "High") {
    bullets.push(
      "Clearly closest row, mutual nearest neighbor, all matching variables compared."
    );
    if (exact_on_observed) {
      bullets.push("Exact match on all matching variables.");
    }
    return { headline: "High-confidence match", bullets };
  }

  if (repeats > 1) {
    bullets.push(
      `${repeats} rows tied at minimum distance (first in file order chosen).`
    );
  }
  if (!mnn_confirmed) {
    bullets.push(
      "One-sided match — supplemental row is closer to a different target."
    );
  }
  if (nndr != null && nndr >= threshold) {
    bullets.push(`Close runner-up (NNDR ${nndr.toFixed(2)}).`);
  }
  if (features_used < nFeatures) {
    bullets.push(
      `Only ${features_used} of ${nFeatures} matching variables available.`
    );
  }
  if (near_miss > 0) {
    bullets.push(
      `${near_miss.toLocaleString()} other row${near_miss === 1 ? "" : "s"} similarly close.`
    );
  }
  if (exact_on_observed) {
    bullets.push(
      features_used < nFeatures
        ? "Exact match on all available variables."
        : "Exact match on all matching variables."
    );
  }

  const headline =
    confidence === "Low"
      ? "Low-confidence match — review before use"
      : "Medium-confidence match";

  return { headline, bullets };
}

/** Colors for the tier chip (Tailwind utility classes). */
export function tierChipClasses(tier: PerTargetDetail["confidence"]): string {
  switch (tier) {
    case "Exact":
      return "bg-emerald-100 text-emerald-900 border-emerald-300";
    case "High":
      return "bg-green-100 text-green-800 border-green-200";
    case "Medium":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "Low":
      return "bg-red-100 text-red-800 border-red-200";
    default:
      return "bg-gray-200 text-gray-700 border-gray-300";
  }
}

/** Sort weight: worst first when descending. */
export function tierRank(tier: PerTargetDetail["confidence"]): number {
  switch (tier) {
    case "Exact":
      return 4;
    case "High":
      return 3;
    case "Medium":
      return 2;
    case "Low":
      return 1;
    default:
      return 0;
  }
}
