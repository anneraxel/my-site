import "server-only";
import { getProductFormChoices } from "@/lib/data/admin";
import { getSiteSettings } from "@/lib/data/settings";
import { formatPrice } from "@/lib/format";

/** Everything the product form needs besides the product itself. */
export async function getProductEditorContext() {
  const [choices, settings] = await Promise.all([getProductFormChoices(), getSiteSettings()]);
  // "$12.00" → "$" (the symbol the website shows for the shop's currency)
  const currencySymbol = formatPrice(0, settings.currency).replace(/[\d.,\s]/g, "") || settings.currency;
  return { choices, tax: settings.tax, currencySymbol };
}
