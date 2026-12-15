# PROJECT_PLAN.md — Website with custom CMS and admin dashboard

Status: **Phase 1 and Phase 2 are complete (Phase 2 approved by Rachelle, 12 Dec 2026; final check: lint, tsc, build, every page at 375/768/1280 with no sideways scrolling). Phase 3 (admin) complete and approved by Rachelle (12 Dec 2026; final check: lint, tsc, build 95 pages, every /admin URL 404 in the production build, role access per section 5). Phase 4 (connect Supabase) in progress. Phase 3 was built in 6 steps: (1) frame: login, sidebar, role-aware navigation, dashboard — DONE; (2) products — DONE (list with search/filters; add/edit form with pictures, price table, details, categories, collections, Google fields; duplicate; delete for admin+ with confirmation; saves NOT CONNECTED until Phase 4); (3) categories, collections, media library — DONE (tree with reorder, add/edit/delete with in-use checks, picture upload/replace/describe; NOT CONNECTED until Phase 4); (4) homepage + pages with the section editor (incl. image_text and enquiry_form sections) — DONE (pages list; page/homepage editor: add from 13 section types, edit fields, hide/show, reorder, remove with confirmation, Google fields and sharing picture; system pages keep their address and cannot be deleted; formatted text cleaned on the server; image_text shown on About Us, enquiry_form "Get a Free Quote" on Printing Services, sending NOT CONNECTED until Phase 4; saves NOT CONNECTED until Phase 4); (5) menus & footer, site settings, redirects — DONE (menu tree editor for header/footer/sidebar with link types page/category/collection/product/web address/heading, icon, picture, description, show/hide, reorder, remove with confirmation; settings form with colour preview and font preview, draft/publish; redirects add/delete with checks; all NOT CONNECTED until Phase 4, and redirects are applied to the public site from Phase 4); (6) enquiries, users & roles, activity log — DONE (inbox with status tabs and search, enquiry page with products, contact links, status, person in charge, private notes, delete with confirmation; users: invite, change role, give access/deactivate, remove, with the database's rules copied: nobody changes their own account, always one active owner; activity log list; all show SAMPLE data and are NOT CONNECTED until Phase 4). Until Phase 4 there is no real sign-in: the admin only exists in `npm run dev` (ADMIN_PREVIEW_ENABLED in src/lib/auth.ts), where sample Owner/Admin/Editor accounts can be chosen; in production builds every /admin URL is 404. Admin saves return "not connected" until Phase 4. Phase 2 history: step 1 (design tokens, header, mega-menu, footer) and step 2 (homepage: sidebar, intro, category circles, product rows; sample products "T-Shirt 1-10" at $9.90) done. Done since: category and collection pages, product detail with instant price quote (quantity × logo option tiers, GST), /products overview (rows per category), Customer Reviews and How to Order pages, generic /[slug] pages. Section types built: hero_slider (layouts "banner" and "split"; homepage uses split hero with rotating product pictures, heading, badges and Google rating), rich_text, category_grid, product_row, category_rows, testimonials, process_steps, cta_banner. Enquiry list page /enquiry built (prices recalculated on the server; Send is NOT CONNECTED until Phase 4). Contact page built (details, opening hours, live Google map, message form; sending NOT CONNECTED until Phase 4). Search built: suggestions from 3 letters (words, categories, products; word-start matching, keyboard support) via /api/search-suggestions, and /search results. /products has category buttons (main + sub) and Sort by (featured, newest, price, name); "Shop by Budget" removed at Rachelle's request. Themed 404 page (search, buttons, popular categories); note: with streaming, missing products/categories return 200 + noindex (documented Next.js behaviour), unknown multi-level URLs return 404. SEO built: sitemap.xml, robots.txt, page titles/descriptions, canonical links, sharing picture (Open Graph), LocalBusiness and Product structured data; site address from NEXT_PUBLIC_SITE_URL or Vercel's production URL. Sections features and faq built; sample text on About Us, Printing Services, FAQs, Recent Projects (PLACEHOLDER copy). Phone/WhatsApp +65 8189 2992 published, GST-registered confirmed, delivery S$30. Decisions at the end of Phase 2: logo_strip dropped (Rachelle: not needed); image_text and enquiry_form are built in Phase 3 together with the section editor; /products price filter dropped (Shop by Budget removed at her request); /products pagination deferred to Phase 4 (lists show up to 100 products). Company email admin@vmom.sg.**
The project (`my-site`) is already created with Next.js, TypeScript, Tailwind CSS, App Router and a `src/` folder, and it is pushed to a public GitHub repository.

## 1. Goal

A professional, fully working website with a custom CMS and a secure admin dashboard at `/admin`. Design inspiration, page structure, navigation and functionality come from https://meowprint.sg/ (layout and behaviour only). All code, copy, images and branding must be original.

## 2. Brand (ASK THE USER BEFORE DESIGNING)

Decided with Rachelle at the start of Phase 2 (stored as sample settings in `src/lib/data/sample/settings.ts`, editable in the admin later):
- **Business:** VMOM, an enquiry/quote site like the reference, selling custom merch: stickers & labels, apparel (T-shirts etc.), corporate gifts and packaging. A few sample products for now; Rachelle adds more later.
- **Logo:** `public/VMOM LOGO.svg` (original). The site uses a trimmed copy at `public/media/brand/vmom-logo.svg` (media library path `brand/vmom-logo.svg`).
- **Colours:** primary `#00417B` (navy), secondary and accent `#FCD512` (yellow), background white `#FFFFFF`, text black `#000000`.
- **Fonts:** Poppins for headings and body (Rachelle switched from Avenir, Dec 2026). Free Google font, self-hosted via next/font (regular 400 and bold 700). Avenir stays on the font list as an option. Font list in `src/lib/brand/fonts.ts`.
- **Tone:** not set yet; sample copy is friendly and plain.
- **Contact:** address, opening hours and Google Maps link from VMOM's Google profile (Dec 2026). No phone/WhatsApp/email yet: +65 8189 2992 is the boss's WhatsApp; publish only if Rachelle confirms. Do not publish personal numbers.
Brand values (name, logo, colours, fonts, contact details) are stored in the database settings, never hardcoded. **Currency: SGD (Singapore dollars, shown as "S$")**, decided by Rachelle in Phase 2; changeable in settings. (This replaces the earlier PHP default.)

## 3. Stack

Next.js (App Router, React, TypeScript) · Tailwind CSS · Supabase (Postgres, Auth, Storage) · GitHub · Vercel. Use the latest stable Next.js already installed in the project (16.x at time of planning) and its matching docs.

## 4. Key decisions already made

- **Enquiry site, not a shop.** Like the reference: visitors add products to an "Enquiry" cart with quantities and send a quote request. There is no online payment, stock or order system. (If Rachelle wants checkout later, that is a plan change.)
- **Prices** show as "From S$X /pc" (currency from settings), or "Request a quote" when a product has no price.
- **Content lives in the database.** The public site reads it server-side. Publishing triggers cache revalidation (`revalidatePath` / `revalidateTag`) so changes appear within seconds with no code change or redeploy.
- **Products save straight to the website** (decision changed 14 Dec 2026 at Rachelle's request, to match the Save / Save & Back / Save & Continue buttons of her reference admin): Save puts the changes live, and an On/Off switch decides whether visitors see the product. Internally the form still goes through product_drafts and publish_product() so the copy is all-or-nothing. Tradeoff: no private product drafts or preview any more; switch a product Off to work on it unseen.
- **Drafts and preview** apply to pages (including the homepage) and site settings. Unpublished edits are stored in separate draft tables that visitors can never read. Preview uses Next.js Draft Mode, available to logged-in staff only. Menus, media, categories, collections and enquiries save immediately (with delete confirmations).
- **Homepage = a page with slug `home`**, made of ordered "sections" (blocks) stored as JSON. Adding, hiding, removing and reordering sections edits the draft block list; Publish makes it live.
- **Old URLs keep working.** Changing a product or page slug creates a redirect automatically (`redirects` table). The app must apply these redirects.
- **Security in layers:** Row Level Security in the database, role checks on the server for every admin route and action, secret key used only on the server.

## 5. Roles

| Can do | Editor | Admin | Owner |
|---|---|---|---|
| Products, categories, collections, media, pages, homepage, SEO, redirects | yes | yes | yes |
| Publish content | yes | yes | yes |
| Delete products, categories, collections, pages | no | yes | yes |
| Navigation, footer, logo, colours, fonts, contact info (site settings) | no | yes | yes |
| View and manage enquiries, activity log | no | yes | yes |
| Invite, promote, deactivate admin accounts | no | no | yes |

Database rules: new sign-ups are inactive until an owner activates them; roles are never read from sign-up metadata; nobody can change their own role; the last active owner can never be removed or demoted. Disable public sign-ups in Supabase Auth settings (admins are invited).

## 6. Public URLs

`/` home · `/products` (listing with search, category, collection, price filters, sorting, pagination) · `/products/[slug]` · `/category/[slug]` (subcategories included) · `/collections/[slug]` · `/search?q=` · `/enquiry` (enquiry cart + form) · `/contact` · `/[slug]` for any other published CMS page · `/sitemap.xml` · `/robots.txt`.
Reserved page slugs (blocked by the database): admin, api, auth, login, preview, products, category, collections, search, enquiry, sitemap, robots.
Every page sets its own title, description, Open Graph image and canonical URL from the database (with site-wide defaults from settings). Product pages include Product structured data.

## 7. Homepage and page sections (block types)

Each block is `{ id, type, visible, props }`. Validate props with Zod per type.
`hero_slider` (slides: image, headline, description, CTA buttons, trust badges) · `category_grid` · `product_row` (by collection, category or manual list) · `category_rows` (one product row per category, for the All Products page) · `features` ("why choose us") · `process_steps` · ~~`logo_strip`~~ (dropped) · `testimonials` · `faq` · `rich_text` · `image_text` · `cta_banner` · `contact_form` · `enquiry_form`.

## 8. Folder structure

```
my-site/
├─ CLAUDE.md  PROJECT_PLAN.md  AGENTS.md
├─ supabase/migrations/0001_initial_schema.sql
├─ supabase/seed.sql                       (sample content, Phase 2/4)
├─ src/
│  ├─ app/
│  │  ├─ (site)/         layout (header/footer from DB), page.tsx (home), products/, category/[slug]/,
│  │  │                  collections/[slug]/, search/, enquiry/, [slug]/
│  │  ├─ admin/          login/ and (dashboard)/ with: products, categories, collections, media, pages,
│  │  │                  homepage, navigation, settings, enquiries, redirects, users, activity
│  │  ├─ api/preview/    enable/disable Draft Mode (staff only)
│  │  └─ sitemap.ts  robots.ts
│  ├─ components/        ui/ (buttons, inputs, dialogs, toasts), site/ (header, mega-menu, product card,
│  │                     filters, footer), sections/ (one component per block type), admin/ (tables,
│  │                     forms, image picker, section editor)
│  ├─ lib/
│  │  ├─ supabase/       browser client, server client, server-only admin client
│  │  ├─ data/           ALL database reads (public site and admin read through here)
│  │  ├─ actions/        ALL writes/publishes (server actions, role-checked, Zod-validated)
│  │  ├─ validation/     Zod schemas shared by forms and actions
│  │  └─ auth.ts         requireRole('editor' | 'admin' | 'owner')
│  └─ middleware / proxy file (use the name this Next.js version expects) — blocks /admin when logged out
├─ .env.local            (never committed)    .env.example (names only)
```

## 9. Database (already designed and tested)

Source of truth: `supabase/migrations/0001_initial_schema.sql`. It was tested on Postgres 16 with stand-ins for Supabase auth/storage (all role, RLS, validation, publishing and enquiry tests passed). It must still be run in a real Supabase project in Phase 4 and re-verified there.

Tables: `profiles` (roles), `media`, `site_settings` + `site_settings_draft`, `categories` (max 2 levels), `tags` (collections), `products`, `product_categories` (one primary), `product_tags`, `product_images`, `product_specs`, `product_drafts`, `pages` + `page_drafts`, `redirects`, `menus` + `menu_items` (max 3 levels, links to page/category/tag/product/url), `enquiries` + `enquiry_items`, `activity_log`.

Functions: `has_role`, `current_app_role`, `submit_enquiry(jsonb)` (the ONLY way the public creates enquiries), `publish_product(uuid)`, `publish_page(uuid)`, `publish_site_settings()`, `search_products(...)` (keyword, category incl. subcategories, collection, price range, sort, pagination; returns cover image and total count).

Rules to respect in app code:
- Public pages select only published data; **never select from draft tables on the public site**.
- "Replace image" updates the `media` row's file path so all references update.
- Images in use cannot be deleted; categories containing products cannot be deleted. Show friendly messages for these.
- Duplicate product = copy into a new draft with slug `-copy` (unique) and no published state.
- Enquiry form: validate with Zod, add a honeypot field, call `submit_enquiry`; email notification (e.g. Resend) is optional and added only if Rachelle supplies an account.
- Settings JSON shape: `{ site_name, tagline, logo_media_id, favicon_media_id, colors{primary,secondary,accent,background,text}, fonts{heading,body}, contact{email,phone,whatsapp,address,hours,map_url}, social{...}, seo{title_template,default_description,og_image_media_id} (the home page's seo_title is used in full, without the template), product_page{image_note,info_note,delivery_note,lead_time_note}, tax{enabled,label,rate}, currency }`. Colours and fonts become CSS variables at render time.
- Product draft JSON and page draft JSON shapes are documented in the comments inside the migration file.
- `tags.layout` (added in Phase 2, before the migration was run): `grid` or `ranked`. Ranked collections (e.g. Best Sellers) show a numbered list with "Best Seller #1" badges, as Rachelle asked.
- `menu_items.icon` (added in Phase 2, before the migration was ever run) holds an icon name from the app's fixed icon list. Header drop-down layout, as Rachelle asked (modelled on the reference): level 1 = header link or drop-down trigger; level 2 = groups; level 3 = links. A group whose links have images renders as picture cards (its heading is hidden); other groups render as icon lists with a heading. The level-1 item's description and link fill the panel's bottom bar ("View all").

## 10. Phases and acceptance checks

Complete and test each phase before starting the next. Tell Rachelle exactly what to open and check at the end of each phase.

**Phase 1 — Plan (done).** Architecture, schema, folder structure.

**Phase 2 — Public website with sample content.**
Build header (logo, search, mega-menu with categories/subcategories/collections, enquiry counter), footer, homepage built from the section components, `/products` with search, filters and sorting, category and collection pages, product detail pages (gallery, specs, price, add to enquiry), enquiry cart + form, contact page, a generic CMS page, 404 page, SEO metadata, sitemap, robots. Responsive for desktop, tablet and mobile.
Sample content must be written **in the exact shape of the database rows** (a `supabase/seed.sql`-compatible set of typed objects) and read **only through `src/lib/data/`**, so Phase 4 swaps the data source without touching components. Label sample data clearly. Use original placeholder images (no copied images from the reference site).
Check: all pages render, navigation and dropdowns work by mouse, keyboard and touch, filters and search work on sample data, enquiry cart works in the browser, no layout breaks at 375px, 768px and 1280px widths, lint/typecheck/build pass.

**Phase 3 — Admin dashboard interface.**
Login page, protected layout with sidebar, role-aware navigation, and complete forms for every admin feature in section 5: products (add, edit, delete, duplicate, publish, images, specs, categories, collections, SEO), media library, homepage and page section editor (add, hide, remove, reorder, per-section fields), pages, navigation and footer editor, site settings (logo, colours, fonts, contact), enquiries inbox, redirects, users and roles, activity log. Include loading states, errors, success messages, delete confirmations and Zod validation. UI first; if any part is not yet wired to Supabase, mark it visibly as "not connected" and do not count it as done.

**Phase 4 — Connect everything to Supabase.**
Progress (15 Dec 2026): CONNECTED: public website reads from Supabase; admin sign-in; products (save straight to the website, On/Off, sort number, duplicate, delete); categories and collections; picture uploads; pages and the homepage (Save draft keeps changes hidden, Publish puts them live, old page addresses forwarded; delete for added pages). Vercel has NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY set and builds again. STILL TO DO: media edit/replace/delete; menus & footer; site settings; redirects screen and applying redirects on the public site; enquiries (admin and public sending); users & roles (needs SUPABASE_SECRET_KEY on the server); Draft Mode preview of unsaved page changes; forgot-password/invite page; remove the "Being connected" notice.
Walk Rachelle through, step by step: create a Supabase project, disable public sign-ups, run `0001_initial_schema.sql` in the SQL Editor, copy the project URL and the publishable key and secret key into `.env.local`, create her login, make her the first owner (SQL at the bottom of the migration), generate TypeScript types, load seed content, switch `src/lib/data` and `src/lib/actions` to Supabase, add middleware route protection, Draft Mode preview, revalidation on publish, image upload to the `media` bucket, and the redirects handling.

**Phase 5 — Test everything.**
Write and run tests and a manual checklist covering: login/logout, route protection (logged-out and each role), RLS from the browser's point of view (a visitor cannot read drafts or enquiries; an editor cannot reach admin-only pages or actions), CRUD for every entity, draft → preview → publish flow, slug-change redirects, enquiry submission and rate limit, image upload/replace/delete rules, data persistence after reload, SEO metadata and sitemap, accessibility basics, mobile responsiveness, Lighthouse run. Fix everything found. Report honestly.

**Phase 6 — Deploy.**
Push to GitHub, create the Vercel project from the repository, add environment variables in Vercel (never in code), set the Supabase auth redirect URLs for the live domain, deploy, connect a custom domain if she has one, then run a live smoke test of public pages, login, publish, and enquiry. Provide a short "how to edit your site" guide for Rachelle.

## 11. Environment variables (names only; values go in `.env.local` and Vercel)

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=     # safe in the browser (protected by RLS)
SUPABASE_SECRET_KEY=                       # SERVER ONLY, never NEXT_PUBLIC_
NEXT_PUBLIC_SITE_URL=
PREVIEW_SECRET=                            # optional extra protection for preview links
```
