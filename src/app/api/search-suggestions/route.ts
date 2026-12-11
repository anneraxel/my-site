import { z } from "zod";
import { getSearchSuggestions } from "@/lib/data/products";
import { MIN_SUGGEST_LENGTH } from "@/lib/search";

const querySchema = z.string().trim().min(MIN_SUGGEST_LENGTH).max(60);

/** GET /api/search-suggestions?q=pol — suggestions for the search box (public, read-only). */
export async function GET(request: Request) {
  const parsed = querySchema.safeParse(new URL(request.url).searchParams.get("q") ?? "");
  if (!parsed.success) {
    return Response.json({ terms: [], categories: [], products: [] });
  }
  const suggestions = await getSearchSuggestions(parsed.data);
  return Response.json(suggestions, { headers: { "Cache-Control": "public, max-age=60" } });
}
