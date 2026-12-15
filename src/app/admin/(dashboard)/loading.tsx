/**
 * Shown inside the admin frame (sidebar and top bar stay visible) while an
 * admin page loads its data. Every admin page reads the database for the
 * signed-in person, so each one needs this waiting area.
 */
export default function AdminPageLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-56 animate-pulse rounded bg-line" />
      <div className="h-12 animate-pulse rounded-[var(--radius-card)] bg-line/70" />
      <div className="h-80 animate-pulse rounded-[var(--radius-card)] bg-line/60" />
    </div>
  );
}
