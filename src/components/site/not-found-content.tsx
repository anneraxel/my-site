import { getCategoriesForRows, getCategorySummaries } from "@/lib/data/catalog";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { NavIcon } from "@/components/ui/icons";
import { SectionCard } from "@/components/ui/section-card";
import { CategoryCircles } from "./category-circles";
import { SearchForm } from "./search-form";

/** "Page not found" message in the site's style, with search and ways back in. */
export async function NotFoundContent() {
  // Subcategories that have a picture, in menu order (first 8).
  const subs = await getCategoriesForRows("sub");
  const categories = (await getCategorySummaries(subs.map((c) => c.id))).filter((c) => c.image).slice(0, 8);

  return (
    <>
      <section className="border-b border-line bg-primary-soft">
        <Container className="py-12 text-center sm:py-16">
          <p aria-hidden="true" className="flex items-center justify-center gap-2 font-heading text-7xl leading-none font-bold text-primary sm:text-8xl">
            4
            <span className="flex size-[0.9em] items-center justify-center rounded-full bg-secondary text-on-secondary">
              <NavIcon icon="package" className="size-[0.55em]" strokeWidth={1.8} />
            </span>
            4
          </p>
          <h1 className="mt-6 font-heading text-3xl font-bold text-foreground sm:text-4xl">
            Oops! We can&apos;t find{" "}
            <span className="underline decoration-secondary decoration-[0.12em] underline-offset-[0.12em] [text-decoration-skip-ink:none]">
              that page
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-muted">
            The link may be old, or the page may have moved. Try searching, or pick one of the options below.
          </p>
          <div className="mx-auto mt-7 max-w-xl text-left">
            <SearchForm id="search-not-found" />
          </div>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/" size="lg">
              Go to homepage
            </ButtonLink>
            <ButtonLink href="/products" size="lg" variant="outline">
              Browse all products
            </ButtonLink>
            <ButtonLink href="/contact" size="lg" variant="ghost">
              Contact us
            </ButtonLink>
          </div>
        </Container>
      </section>

      {categories.length > 0 && (
        <Container className="py-8 lg:py-10">
          <SectionCard aria-labelledby="not-found-categories">
            <h2 id="not-found-categories" className="mb-4 text-center font-heading text-xl font-bold text-foreground">
              Popular categories
            </h2>
            <CategoryCircles categories={categories} showCounts={false} />
          </SectionCard>
        </Container>
      )}
    </>
  );
}
