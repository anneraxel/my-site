/** Formatting helpers shared by server and client components. */

const LOCALE_FOR_CURRENCY: Record<string, string> = {
  SGD: "en-SG", // shows "$9.90"
  PHP: "en-PH", // shows "₱9.90"
  MYR: "ms-MY",
  USD: "en-US",
};

export function formatPrice(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(LOCALE_FOR_CURRENCY[currency] ?? "en", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

/** "11 Dec 2026, 4:15 pm" in Singapore time (same on server and browser). */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-SG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Singapore",
  }).format(new Date(iso));
}
