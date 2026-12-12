/** Yellow note on screens that show sample rows until the database is connected. */
export function SampleNotice({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-[var(--radius-control)] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
      <strong>Sample data:</strong> {children}
    </p>
  );
}
