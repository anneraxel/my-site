/** Result of a save/delete: green for success, amber for "not connected yet", red for errors. */
export type ActionTone = "success" | "info" | "error";

const TONES: Record<ActionTone, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  info: "border-amber-200 bg-amber-50 text-amber-900",
  error: "border-red-200 bg-red-50 text-red-800",
};

export function ActionMessage({ tone, children }: { tone: ActionTone; children: React.ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-[var(--radius-control)] border px-4 py-3 text-sm ${TONES[tone]}`}
    >
      {children}
    </p>
  );
}

export function toneFor(result: { ok: boolean; notConnected?: boolean }): ActionTone {
  return result.ok ? "success" : result.notConnected ? "info" : "error";
}
