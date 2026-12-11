/** Five stars filled to the given score (e.g. 4.7). Screen readers hear "Rated 4.7 out of 5". */
export function StarRating({ rating, size = 16 }: { rating: number; size?: number }) {
  const percent = Math.max(0, Math.min(5, rating)) * 20;
  const stars = (
    <span className="flex">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <path
            fill="currentColor"
            d="m12 2.5 2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.2l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8L12 2.5Z"
          />
        </svg>
      ))}
    </span>
  );
  return (
    <span role="img" aria-label={`Rated ${rating} out of 5`} className="relative inline-flex">
      <span className="text-line">{stars}</span>
      <span className="absolute inset-y-0 left-0 overflow-hidden text-amber-400" style={{ width: `${percent}%` }}>
        {stars}
      </span>
    </span>
  );
}
