"use client";

/** Small pause / play button for pictures that change by themselves. */
export function RotatePauseButton({ paused, onClick, className = "" }: { paused: boolean; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={paused ? "Play the pictures" : "Pause the pictures"}
      title={paused ? "Play" : "Pause"}
      className={`flex size-7 items-center justify-center rounded-full text-primary hover:bg-primary-soft ${className}`}
    >
      {paused ? (
        <svg viewBox="0 0 24 24" className="size-3.5" fill="currentColor" aria-hidden="true">
          <path d="M8 5.5v13l10-6.5-10-6.5Z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="size-3.5" fill="currentColor" aria-hidden="true">
          <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
        </svg>
      )}
    </button>
  );
}
