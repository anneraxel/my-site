/**
 * SAMPLE DATA helper: readable, stable UUIDs for the sample rows.
 * Format: <table prefix>000000-0000-4000-8000-<number>, e.g.
 * sampleId("c1", 3) -> "c1000000-0000-4000-8000-000000000003".
 * Phase 4 replaces sample data with real database rows.
 */
export const sampleId = (prefix: string, n: number) =>
  `${prefix}000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

/** One fixed timestamp for sample rows, so output is the same every build. */
export const SAMPLE_TIME = "2026-12-01T09:00:00Z";
