import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";

/**
 * TEMPORARY PLACEHOLDER (Phase 2, step 1).
 * Step 2 replaces this with the homepage built from the "home" page's
 * sections in the database. Not finished functionality.
 */
export default function HomePage() {
  return (
    <Container className="py-20">
      <div className="rounded-[var(--radius-card)] border-2 border-dashed border-line bg-surface p-10 text-center">
        <p className="text-sm font-bold tracking-wider text-muted uppercase">Placeholder</p>
        <h1 className="mt-3 text-3xl font-black text-primary">Homepage sections arrive in step 2</h1>
        <p className="mx-auto mt-3 max-w-xl text-muted">
          This box is temporary. For now, check the header, menus and footer around it.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/products">Primary button</ButtonLink>
          <ButtonLink href="/products" variant="secondary">
            Secondary button
          </ButtonLink>
          <ButtonLink href="/products" variant="outline">
            Outline button
          </ButtonLink>
        </div>
      </div>
    </Container>
  );
}
