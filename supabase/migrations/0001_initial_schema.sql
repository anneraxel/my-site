-- =====================================================================
--  0001_initial_schema.sql
--  Website CMS: products, pages, homepage sections, media, menus,
--  site settings, enquiries, admin roles, drafts and publishing.
--  Target: Supabase (Postgres 15+). Run once in the Supabase SQL Editor
--  (Phase 4). Do not edit the public site to change content; edit the DB.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Types and helpers
-- ---------------------------------------------------------------------

-- Declaration order matters: editor < admin < owner (used by has_role).
create type public.app_role as enum ('editor', 'admin', 'owner');
create type public.content_status as enum ('draft', 'published', 'archived');
create type public.enquiry_status as enum ('new', 'in_progress', 'quoted', 'won', 'closed', 'spam');

-- URL-safe slug: lowercase letters, numbers, single hyphens.
create domain public.slug as text
  check (value ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(value) <= 120);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 2. Admin accounts and roles
-- ---------------------------------------------------------------------

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null default '' check (char_length(full_name) <= 120),
  role        public.app_role not null default 'editor',
  is_active   boolean not null default false,   -- new accounts have no access until an owner activates them
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create or replace function public.current_app_role()
returns public.app_role language sql stable security definer set search_path = '' as $$
  select p.role from public.profiles p where p.id = auth.uid() and p.is_active
$$;

create or replace function public.has_role(min_role public.app_role)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.current_app_role() >= min_role, false)
$$;

-- Every new auth user gets an inactive profile. Roles are never taken
-- from sign-up metadata, so nobody can sign themselves up as an admin.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Blocks privilege escalation and protects the last owner.
-- Runs as the caller, so current_user is 'authenticated' for website/API
-- requests and 'postgres' in the Supabase SQL Editor (trusted).
create or replace function public.guard_profile_changes()
returns trigger language plpgsql set search_path = '' as $$
declare
  via_api boolean := current_user in ('anon', 'authenticated');
begin
  if tg_op = 'UPDATE' and via_api then
    if (new.role is distinct from old.role
        or new.is_active is distinct from old.is_active
        or new.email is distinct from old.email)
       and not public.has_role('owner') then
      raise exception 'Only an owner can change roles, email addresses or account status'
        using errcode = '42501';
    end if;
    if new.id = auth.uid()
       and (new.role is distinct from old.role or new.is_active is distinct from old.is_active) then
      raise exception 'You cannot change your own role or deactivate your own account'
        using errcode = '42501';
    end if;
  end if;

  if old.role = 'owner' and old.is_active
     and (tg_op = 'DELETE' or new.role <> 'owner' or not new.is_active)
     and not exists (
       select 1 from public.profiles
       where role = 'owner' and is_active and id <> old.id
     ) then
    raise exception 'There must always be at least one active owner';
  end if;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

create trigger guard_profile_update before update on public.profiles
  for each row execute function public.guard_profile_changes();
create trigger guard_profile_delete before delete on public.profiles
  for each row execute function public.guard_profile_changes();

-- ---------------------------------------------------------------------
-- 3. Media library
-- ---------------------------------------------------------------------

create table public.media (
  id            uuid primary key default gen_random_uuid(),
  storage_path  text not null unique,           -- path inside the 'media' storage bucket
  file_name     text not null check (char_length(file_name) between 1 and 255),
  mime_type     text not null check (mime_type in
                  ('image/jpeg','image/png','image/webp','image/gif','image/svg+xml','image/avif')),
  size_bytes    integer not null check (size_bytes > 0 and size_bytes <= 10485760),  -- 10 MB
  width         integer check (width > 0),
  height        integer check (height > 0),
  alt_text      text not null default '' check (char_length(alt_text) <= 300),
  folder        text not null default 'general' check (folder ~ '^[a-z0-9-]{1,40}$'),
  uploaded_by   uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
-- "Replace image" updates storage_path on the same row, so every product,
-- banner and logo that uses this media id updates automatically.

-- ---------------------------------------------------------------------
-- 4. Site settings (logo, colours, fonts, contact, SEO defaults)
-- ---------------------------------------------------------------------
-- data shape (validated in the app with Zod):
-- { site_name, tagline, logo_media_id, favicon_media_id,
--   colors: { primary, secondary, accent, background, text },
--   fonts:  { heading, body },
--   contact:{ email, phone, whatsapp, address, hours, map_url },
--   social: { facebook, instagram, tiktok, linkedin, youtube },
--   seo:    { title_template, default_description, og_image_media_id },
--   currency: 'PHP' }

create table public.site_settings (
  id            smallint primary key default 1 check (id = 1),
  data          jsonb not null default '{}' check (jsonb_typeof(data) = 'object'),
  published_at  timestamptz,
  updated_by    uuid references public.profiles (id) on delete set null,
  updated_at    timestamptz not null default now()
);

create table public.site_settings_draft (
  id          smallint primary key default 1 check (id = 1),
  data        jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_by  uuid references public.profiles (id) on delete set null default auth.uid(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 5. Catalogue: categories, collections (tags), products
-- ---------------------------------------------------------------------

create table public.categories (
  id               uuid primary key default gen_random_uuid(),
  parent_id        uuid references public.categories (id) on delete restrict,
  name             text not null check (char_length(name) between 1 and 120),
  slug             public.slug not null unique,
  description      text not null default '' check (char_length(description) <= 5000),
  image_id         uuid references public.media (id) on delete set null,
  position         integer not null default 0,
  is_visible       boolean not null default true,
  seo_title        text check (char_length(seo_title) <= 120),
  seo_description  text check (char_length(seo_description) <= 320),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (parent_id is null or parent_id <> id)
);
create index categories_parent_idx on public.categories (parent_id, position);

-- Category > Subcategory only (two levels). This also makes loops impossible.
create or replace function public.check_category_depth()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.parent_id is not null then
    if exists (select 1 from public.categories where id = new.parent_id and parent_id is not null) then
      raise exception 'Subcategories can only be one level deep';
    end if;
    if exists (select 1 from public.categories where parent_id = new.id) then
      raise exception 'A category that has subcategories cannot become a subcategory';
    end if;
  end if;
  return new;
end $$;

create trigger categories_depth before insert or update of parent_id on public.categories
  for each row execute function public.check_category_depth();

-- Collections such as "Bestsellers", "New Arrivals", "Eco-Friendly".
create table public.tags (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(name) between 1 and 80),
  slug             public.slug not null unique,
  description      text not null default '' check (char_length(description) <= 2000),
  layout           text not null default 'grid' check (layout in ('grid', 'ranked')),  -- 'ranked' numbers products (e.g. Best Sellers)
  position         integer not null default 0,
  is_visible       boolean not null default true,
  seo_title        text check (char_length(seo_title) <= 120),
  seo_description  text check (char_length(seo_description) <= 320),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Live (published) product data. Unpublished edits live in product_drafts.
create table public.products (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null check (char_length(name) between 1 and 200),
  slug               public.slug not null unique,
  code               text check (char_length(code) <= 60),
  short_description  text not null default '' check (char_length(short_description) <= 500),
  description        text not null default '' check (char_length(description) <= 50000), -- sanitised HTML
  price_from         numeric(12,2) check (price_from >= 0),      -- null = "Request a quote"
  price_suffix       text not null default '/pc' check (char_length(price_suffix) <= 20),
  min_order_qty      integer check (min_order_qty > 0),
  lead_time          text check (char_length(lead_time) <= 120),
  badge              text check (char_length(badge) <= 40),       -- e.g. "Best Seller"
  is_featured        boolean not null default false,
  sort_order         integer not null default 0,
  status             public.content_status not null default 'draft',
  seo_title          text check (char_length(seo_title) <= 120),
  seo_description    text check (char_length(seo_description) <= 320),
  og_image_id        uuid references public.media (id) on delete set null,
  published_at       timestamptz,
  created_by         uuid references public.profiles (id) on delete set null default auth.uid(),
  updated_by         uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  search             tsvector generated always as (
                       setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
                       setweight(to_tsvector('english', coalesce(code, '')), 'A') ||
                       setweight(to_tsvector('english', coalesce(short_description, '')), 'B') ||
                       setweight(to_tsvector('english', coalesce(description, '')), 'C')
                     ) stored,
  check (status <> 'published' or published_at is not null)
);
create index products_search_idx on public.products using gin (search);
create index products_listing_idx on public.products (status, is_featured desc, sort_order);

-- A product can appear in several categories; exactly one is its main one.
create table public.product_categories (
  product_id   uuid not null references public.products (id) on delete cascade,
  category_id  uuid not null references public.categories (id) on delete restrict,
  is_primary   boolean not null default false,
  primary key (product_id, category_id)
);
create unique index product_one_primary_category
  on public.product_categories (product_id) where is_primary;
create index product_categories_category_idx on public.product_categories (category_id);

create table public.product_tags (
  product_id  uuid not null references public.products (id) on delete cascade,
  tag_id      uuid not null references public.tags (id) on delete cascade,
  primary key (product_id, tag_id)
);
create index product_tags_tag_idx on public.product_tags (tag_id);

create table public.product_images (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  media_id    uuid not null references public.media (id) on delete restrict, -- in-use images can't be deleted
  position    integer not null default 0,
  alt_text    text check (char_length(alt_text) <= 300),                 -- overrides media alt text
  unique (product_id, media_id)
);
create index product_images_order_idx on public.product_images (product_id, position);

create table public.product_specs (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  label       text not null check (char_length(label) between 1 and 80),
  value       text not null check (char_length(value) between 1 and 500),
  position    integer not null default 0
);
create index product_specs_order_idx on public.product_specs (product_id, position);

-- Instant price quote: each option is one way to decorate the product (e.g.
-- "1 Colour Logo (≤ 10cm)", method "Silkscreen printing") with a price per
-- piece, BEFORE tax, for each quantity a visitor can pick.
-- tiers shape: [ { "qty": 20, "price": 10.76 }, { "qty": 30, "price": 10.10 }, ... ]
-- Quantities above the largest tier are "request a quote".
create table public.product_price_options (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  method      text not null default '' check (char_length(method) <= 80),
  image_id    uuid references public.media (id) on delete set null,
  position    integer not null default 0,
  tiers       jsonb not null default '[]'
              check (jsonb_typeof(tiers) = 'array' and jsonb_array_length(tiers) <= 50)
);
create index product_price_options_order_idx on public.product_price_options (product_id, position);

-- Pending, unpublished edits (full form snapshot). Shape:
-- { name, slug, code, short_description, description, price_from, price_suffix,
--   min_order_qty, lead_time, badge, is_featured, seo_title, seo_description,
--   og_image_id, categories:[{category_id,is_primary}], tag_ids:[uuid],
--   images:[{media_id,alt_text}], specs:[{label,value}],
--   price_options:[{name,method,image_id,tiers:[{qty,price}]}] }
create table public.product_drafts (
  product_id  uuid primary key references public.products (id) on delete cascade,
  data        jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_by  uuid references public.profiles (id) on delete set null default auth.uid(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 6. Pages (including the homepage) built from sections ("blocks")
-- ---------------------------------------------------------------------
-- content shape: { blocks: [ { id, type, visible, props } ] }
-- Block types (validated in the app): hero_slider, category_grid,
-- product_row, features, process_steps, logo_strip, testimonials,
-- faq, rich_text, image_text, cta_banner, contact_form, enquiry_form,
-- category_rows.
-- Adding / hiding / removing / reordering homepage sections = editing
-- this array in the draft, then publishing.

create table public.pages (
  id               uuid primary key default gen_random_uuid(),
  slug             public.slug not null unique,
  title            text not null check (char_length(title) between 1 and 200),
  is_system        boolean not null default false,  -- home/contact: can't be deleted or renamed
  status           public.content_status not null default 'draft',
  content          jsonb not null default '{"blocks": []}'
                     check (jsonb_typeof(content -> 'blocks') = 'array'),
  seo_title        text check (char_length(seo_title) <= 120),
  seo_description  text check (char_length(seo_description) <= 320),
  og_image_id      uuid references public.media (id) on delete set null,
  published_at     timestamptz,
  created_by       uuid references public.profiles (id) on delete set null default auth.uid(),
  updated_by       uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (status <> 'published' or published_at is not null),
  -- Pages the owner adds can't take addresses the website itself uses.
  -- Built-in pages (home, contact, products) are allowed: the "products"
  -- page holds the sections shown on /products.
  check (is_system or slug not in (
    'admin','api','auth','login','preview','products','category',
    'collections','search','enquiry','sitemap','robots'))
);

-- Draft shape: { title, slug, seo_title, seo_description, og_image_id, blocks: [...] }
create table public.page_drafts (
  page_id     uuid primary key references public.pages (id) on delete cascade,
  data        jsonb not null check (jsonb_typeof(data) = 'object'
                                    and jsonb_typeof(data -> 'blocks') = 'array'),
  updated_by  uuid references public.profiles (id) on delete set null default auth.uid(),
  updated_at  timestamptz not null default now()
);

-- Old URLs keep working after a slug change (SEO).
create table public.redirects (
  id           uuid primary key default gen_random_uuid(),
  from_path    text not null unique check (from_path ~ '^/\S*$'),
  to_path      text not null check (to_path ~ '^(/\S*|https?://\S+)$'),
  status_code  smallint not null default 301 check (status_code in (301, 302, 307, 308)),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (from_path <> to_path)
);

-- ---------------------------------------------------------------------
-- 7. Navigation menus (header mega-menu, footer columns)
-- ---------------------------------------------------------------------

create table public.menus (
  id          uuid primary key default gen_random_uuid(),
  key         text not null unique check (key ~ '^[a-z0-9_-]{1,40}$'),  -- 'header', 'footer'
  name        text not null check (char_length(name) between 1 and 80),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.menu_items (
  id               uuid primary key default gen_random_uuid(),
  menu_id          uuid not null references public.menus (id) on delete cascade,
  parent_id        uuid references public.menu_items (id) on delete cascade,
  label            text not null check (char_length(label) between 1 and 80),
  description      text check (char_length(description) <= 200),
  link_type        text not null check (link_type in ('url','page','category','tag','product','none')),
  url              text check (url ~ '^(/\S*|https?://\S+|mailto:\S+|tel:\S+)$'),
  page_id          uuid references public.pages (id) on delete cascade,
  category_id      uuid references public.categories (id) on delete cascade,
  tag_id           uuid references public.tags (id) on delete cascade,
  product_id       uuid references public.products (id) on delete cascade,
  image_id         uuid references public.media (id) on delete set null,
  icon             text check (icon ~ '^[a-z0-9-]{1,40}$'),             -- name from the app's icon list, e.g. 'gift'
  open_in_new_tab  boolean not null default false,
  is_visible       boolean not null default true,
  position         integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  -- exactly one target that matches link_type
  check (
    num_nonnulls(page_id, category_id, tag_id, product_id)
      = case when link_type in ('url', 'none') then 0 else 1 end
    and (link_type = 'url') = (url is not null)
    and (link_type <> 'page'     or page_id     is not null)
    and (link_type <> 'category' or category_id is not null)
    and (link_type <> 'tag'      or tag_id      is not null)
    and (link_type <> 'product'  or product_id  is not null)
  )
);
create index menu_items_tree_idx on public.menu_items (menu_id, parent_id, position);

create or replace function public.check_menu_item_parent()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_parent uuid := new.parent_id;
  v_menu   uuid;
  v_depth  int := 1;
begin
  if new.parent_id is null then return new; end if;
  select menu_id into v_menu from public.menu_items where id = new.parent_id;
  if v_menu is distinct from new.menu_id then
    raise exception 'A menu item and its parent must belong to the same menu';
  end if;
  while v_parent is not null loop
    if v_parent = new.id then
      raise exception 'A menu item cannot be placed inside itself';
    end if;
    v_depth := v_depth + 1;
    if v_depth > 3 then
      raise exception 'Menus can be at most three levels deep';
    end if;
    select parent_id into v_parent from public.menu_items where id = v_parent;
  end loop;
  return new;
end $$;

create trigger menu_items_parent before insert or update of parent_id, menu_id on public.menu_items
  for each row execute function public.check_menu_item_parent();

-- ---------------------------------------------------------------------
-- 8. Customer enquiries (contact form + enquiry cart)
-- ---------------------------------------------------------------------

create sequence public.enquiry_ref_seq start 1001;

create table public.enquiries (
  id              uuid primary key default gen_random_uuid(),
  reference       text not null unique default ('ENQ-' || nextval('public.enquiry_ref_seq')),
  name            text not null check (char_length(name) between 1 and 120),
  email           text not null check (char_length(email) <= 254
                                       and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone           text check (char_length(phone) <= 40),
  company         text check (char_length(company) <= 160),
  message         text not null check (char_length(message) between 1 and 5000),
  budget          text check (char_length(budget) <= 80),
  deadline        date,
  source_path     text check (char_length(source_path) <= 500),
  status          public.enquiry_status not null default 'new',
  assigned_to     uuid references public.profiles (id) on delete set null,
  internal_notes  text not null default '' check (char_length(internal_notes) <= 10000),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index enquiries_inbox_idx on public.enquiries (status, created_at desc);
create index enquiries_email_recent_idx on public.enquiries (email, created_at desc);

create table public.enquiry_items (
  id            uuid primary key default gen_random_uuid(),
  enquiry_id    uuid not null references public.enquiries (id) on delete cascade,
  product_id    uuid references public.products (id) on delete set null,
  product_name  text not null,          -- snapshot, so the enquiry still reads correctly if the product changes
  quantity      integer not null check (quantity between 1 and 1000000),
  notes         text check (char_length(notes) <= 1000)
);
create index enquiry_items_enquiry_idx on public.enquiry_items (enquiry_id);

-- The ONLY way the public can create an enquiry. Visitors can never read
-- enquiries. Product names come from the database, not from the visitor.
create or replace function public.submit_enquiry(payload jsonb)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_email   text := lower(trim(payload ->> 'email'));
  v_items   jsonb := coalesce(payload -> 'items', '[]'::jsonb);
  v_id      uuid;
  v_ref     text;
  v_item    jsonb;
  v_product record;
begin
  if jsonb_typeof(payload) is distinct from 'object' then
    raise exception 'Invalid enquiry' using errcode = '22023';
  end if;
  if coalesce(trim(payload ->> 'name'), '') = ''
     or coalesce(v_email, '') = ''
     or coalesce(trim(payload ->> 'message'), '') = '' then
    raise exception 'Name, email and message are required' using errcode = '22023';
  end if;
  if jsonb_typeof(v_items) <> 'array' or jsonb_array_length(v_items) > 50 then
    raise exception 'An enquiry can include up to 50 products' using errcode = '22023';
  end if;
  if (select count(*) from public.enquiries
      where email = v_email and created_at > now() - interval '10 minutes') >= 3 then
    raise exception 'Too many enquiries from this email. Please try again in a few minutes.'
      using errcode = 'P0001';
  end if;

  insert into public.enquiries (name, email, phone, company, message, budget, deadline, source_path)
  values (
    trim(payload ->> 'name'),
    v_email,
    nullif(trim(payload ->> 'phone'), ''),
    nullif(trim(payload ->> 'company'), ''),
    trim(payload ->> 'message'),
    nullif(trim(payload ->> 'budget'), ''),
    nullif(payload ->> 'deadline', '')::date,
    left(payload ->> 'source_path', 500)
  )
  returning id, reference into v_id, v_ref;

  for v_item in select value from jsonb_array_elements(v_items) loop
    select p.id, p.name into v_product
    from public.products p
    where p.id = (v_item ->> 'product_id')::uuid and p.status = 'published';
    if not found then
      raise exception 'One of the products in your enquiry is no longer available' using errcode = '22023';
    end if;
    insert into public.enquiry_items (enquiry_id, product_id, product_name, quantity, notes)
    values (v_id, v_product.id, v_product.name, (v_item ->> 'quantity')::int,
            nullif(left(v_item ->> 'notes', 1000), ''));
  end loop;

  return v_ref;
end $$;

-- ---------------------------------------------------------------------
-- 9. Activity log (who changed what)
-- ---------------------------------------------------------------------

create table public.activity_log (
  id           bigint generated always as identity primary key,
  actor_id     uuid references public.profiles (id) on delete set null default auth.uid(),
  action       text not null check (char_length(action) <= 60),
  entity_type  text not null check (char_length(entity_type) <= 40),
  entity_id    uuid,
  details      jsonb not null default '{}',
  created_at   timestamptz not null default now()
);
create index activity_log_recent_idx on public.activity_log (created_at desc);

-- ---------------------------------------------------------------------
-- 10. Publishing (draft -> live), all-or-nothing transactions.
--     Run with the caller's permissions, so RLS still applies.
-- ---------------------------------------------------------------------

create or replace function public.publish_product(p_product_id uuid)
returns void language plpgsql set search_path = '' as $$
declare
  d           jsonb;
  v_old_slug  text;
  v_new_slug  text;
  v_was_live  boolean;
begin
  if not public.has_role('editor') then
    raise exception 'You do not have permission to publish' using errcode = '42501';
  end if;

  select slug, status = 'published' into v_old_slug, v_was_live
  from public.products where id = p_product_id for update;
  if not found then raise exception 'Product not found'; end if;

  select data into d from public.product_drafts where product_id = p_product_id;

  if d is not null then
    update public.products set
      name              = d ->> 'name',
      slug              = d ->> 'slug',
      code              = nullif(d ->> 'code', ''),
      short_description = coalesce(d ->> 'short_description', ''),
      description       = coalesce(d ->> 'description', ''),
      price_from        = nullif(d ->> 'price_from', '')::numeric,
      price_suffix      = coalesce(nullif(d ->> 'price_suffix', ''), '/pc'),
      min_order_qty     = nullif(d ->> 'min_order_qty', '')::int,
      lead_time         = nullif(d ->> 'lead_time', ''),
      badge             = nullif(d ->> 'badge', ''),
      is_featured       = coalesce((d ->> 'is_featured')::boolean, false),
      seo_title         = nullif(d ->> 'seo_title', ''),
      seo_description   = nullif(d ->> 'seo_description', ''),
      og_image_id       = nullif(d ->> 'og_image_id', '')::uuid,
      updated_by        = auth.uid()
    where id = p_product_id;

    delete from public.product_categories where product_id = p_product_id;
    insert into public.product_categories (product_id, category_id, is_primary)
    select p_product_id, (c ->> 'category_id')::uuid, coalesce((c ->> 'is_primary')::boolean, false)
    from jsonb_array_elements(coalesce(d -> 'categories', '[]')) c;

    delete from public.product_tags where product_id = p_product_id;
    insert into public.product_tags (product_id, tag_id)
    select distinct p_product_id, t::uuid
    from jsonb_array_elements_text(coalesce(d -> 'tag_ids', '[]')) t;

    delete from public.product_images where product_id = p_product_id;
    insert into public.product_images (product_id, media_id, position, alt_text)
    select p_product_id, (i ->> 'media_id')::uuid, (n - 1)::int, nullif(i ->> 'alt_text', '')
    from jsonb_array_elements(coalesce(d -> 'images', '[]')) with ordinality as x(i, n);

    delete from public.product_specs where product_id = p_product_id;
    insert into public.product_specs (product_id, label, value, position)
    select p_product_id, s ->> 'label', s ->> 'value', (n - 1)::int
    from jsonb_array_elements(coalesce(d -> 'specs', '[]')) with ordinality as x(s, n);

    delete from public.product_price_options where product_id = p_product_id;
    insert into public.product_price_options (product_id, name, method, image_id, position, tiers)
    select p_product_id, o ->> 'name', coalesce(o ->> 'method', ''),
           nullif(o ->> 'image_id', '')::uuid, (n - 1)::int, coalesce(o -> 'tiers', '[]')
    from jsonb_array_elements(coalesce(d -> 'price_options', '[]')) with ordinality as x(o, n);

    delete from public.product_drafts where product_id = p_product_id;
  end if;

  if not exists (select 1 from public.product_categories
                 where product_id = p_product_id and is_primary) then
    raise exception 'Choose a main category before publishing' using errcode = '22023';
  end if;

  update public.products
  set status = 'published', published_at = coalesce(published_at, now()), updated_by = auth.uid()
  where id = p_product_id
  returning slug into v_new_slug;

  if v_was_live and v_old_slug <> v_new_slug then
    delete from public.redirects where from_path = '/products/' || v_new_slug;
    insert into public.redirects (from_path, to_path)
    values ('/products/' || v_old_slug, '/products/' || v_new_slug)
    on conflict (from_path) do update set to_path = excluded.to_path, updated_at = now();
  end if;

  insert into public.activity_log (action, entity_type, entity_id)
  values ('publish', 'product', p_product_id);
end $$;

create or replace function public.publish_page(p_page_id uuid)
returns void language plpgsql set search_path = '' as $$
declare
  d           jsonb;
  v_page      public.pages%rowtype;
  v_new_slug  text;
begin
  if not public.has_role('editor') then
    raise exception 'You do not have permission to publish' using errcode = '42501';
  end if;

  select * into v_page from public.pages where id = p_page_id for update;
  if not found then raise exception 'Page not found'; end if;

  select data into d from public.page_drafts where page_id = p_page_id;

  if d is not null then
    v_new_slug := case when v_page.is_system then v_page.slug
                       else coalesce(nullif(d ->> 'slug', ''), v_page.slug) end;
    update public.pages set
      title           = coalesce(nullif(d ->> 'title', ''), title),
      slug            = v_new_slug,
      content         = jsonb_build_object('blocks', d -> 'blocks'),
      seo_title       = nullif(d ->> 'seo_title', ''),
      seo_description = nullif(d ->> 'seo_description', ''),
      og_image_id     = nullif(d ->> 'og_image_id', '')::uuid,
      updated_by      = auth.uid()
    where id = p_page_id;
    delete from public.page_drafts where page_id = p_page_id;
  else
    v_new_slug := v_page.slug;
  end if;

  update public.pages
  set status = 'published', published_at = coalesce(published_at, now()), updated_by = auth.uid()
  where id = p_page_id;

  if v_page.status = 'published' and v_page.slug <> v_new_slug then
    delete from public.redirects where from_path = '/' || v_new_slug;
    insert into public.redirects (from_path, to_path)
    values ('/' || v_page.slug, '/' || v_new_slug)
    on conflict (from_path) do update set to_path = excluded.to_path, updated_at = now();
  end if;

  insert into public.activity_log (action, entity_type, entity_id)
  values ('publish', 'page', p_page_id);
end $$;

create or replace function public.publish_site_settings()
returns void language plpgsql set search_path = '' as $$
declare d jsonb;
begin
  if not public.has_role('admin') then
    raise exception 'You do not have permission to publish settings' using errcode = '42501';
  end if;
  select data into d from public.site_settings_draft where id = 1;
  if d is null then raise exception 'There are no unpublished settings changes'; end if;
  update public.site_settings
  set data = d, published_at = now(), updated_by = auth.uid(), updated_at = now()
  where id = 1;
  delete from public.site_settings_draft where id = 1;
  insert into public.activity_log (action, entity_type) values ('publish', 'site_settings');
end $$;

-- ---------------------------------------------------------------------
-- 11. Product search and filtering (used by /products, categories,
--     collections and /search). Returns only published products.
-- ---------------------------------------------------------------------

create or replace function public.search_products(
  p_query          text    default null,
  p_category_slug  text    default null,  -- includes its subcategories
  p_tag_slug       text    default null,
  p_min_price      numeric default null,
  p_max_price      numeric default null,
  p_sort           text    default 'featured', -- featured | newest | price_asc | price_desc | name
  p_limit          int     default 24,
  p_offset         int     default 0
)
returns table (
  id uuid, name text, slug text, code text, short_description text,
  price_from numeric, price_suffix text, badge text, is_featured boolean,
  cover_path text, cover_alt text, total_count bigint
)
language sql stable set search_path = '' as $$
  with q as (
    select nullif(trim(p_query), '') as raw,
           case when nullif(trim(p_query), '') is null then null
                else websearch_to_tsquery('english', p_query) end as tsq
  ),
  cats as (
    select c.id from public.categories c
    where c.slug = p_category_slug
       or c.parent_id = (select c2.id from public.categories c2 where c2.slug = p_category_slug)
  ),
  filtered as (
    select p.*, count(*) over () as total
    from public.products p, q
    where p.status = 'published'
      and (q.raw is null
           or p.search @@ q.tsq
           or p.name ilike '%' || q.raw || '%'
           or p.code ilike '%' || q.raw || '%')
      and (p_category_slug is null or exists (
            select 1 from public.product_categories pc
            where pc.product_id = p.id and pc.category_id in (select cats.id from cats)))
      and (p_tag_slug is null or exists (
            select 1 from public.product_tags pt join public.tags t on t.id = pt.tag_id
            where pt.product_id = p.id and t.slug = p_tag_slug))
      and (p_min_price is null or p.price_from >= p_min_price)
      and (p_max_price is null or p.price_from <= p_max_price)
  )
  select f.id, f.name, f.slug::text, f.code, f.short_description,
         f.price_from, f.price_suffix, f.badge, f.is_featured,
         img.storage_path, img.alt, f.total
  from filtered f
  left join lateral (
    select m.storage_path, coalesce(pi.alt_text, nullif(m.alt_text, ''), f.name) as alt
    from public.product_images pi join public.media m on m.id = pi.media_id
    where pi.product_id = f.id
    order by pi.position
    limit 1
  ) img on true
  order by
    case when p_sort = 'price_asc'  then f.price_from end asc nulls last,
    case when p_sort = 'price_desc' then f.price_from end desc nulls last,
    case when p_sort = 'newest'     then f.published_at end desc,
    case when p_sort = 'name'       then f.name end asc,
    f.is_featured desc, f.sort_order, f.name
  limit least(greatest(p_limit, 1), 100)
  offset greatest(p_offset, 0)
$$;

-- ---------------------------------------------------------------------
-- 12. updated_at triggers
-- ---------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array[
    'profiles','media','site_settings','site_settings_draft','categories','tags',
    'products','product_drafts','pages','page_drafts','redirects','menus',
    'menu_items','enquiries'
  ] loop
    execute format(
      'create trigger set_updated_at before update on public.%I
       for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 13. Row Level Security
--     Visitors (anon): read published/visible content only.
--     editor: products, categories, collections, media, pages, redirects.
--     admin:  + delete, navigation, site settings, enquiries, activity log.
--     owner:  + admin accounts and permissions.
-- ---------------------------------------------------------------------

alter table public.profiles             enable row level security;
alter table public.media                enable row level security;
alter table public.site_settings        enable row level security;
alter table public.site_settings_draft  enable row level security;
alter table public.categories           enable row level security;
alter table public.tags                 enable row level security;
alter table public.products             enable row level security;
alter table public.product_categories   enable row level security;
alter table public.product_tags         enable row level security;
alter table public.product_images       enable row level security;
alter table public.product_specs        enable row level security;
alter table public.product_price_options enable row level security;
alter table public.product_drafts       enable row level security;
alter table public.pages                enable row level security;
alter table public.page_drafts          enable row level security;
alter table public.redirects            enable row level security;
alter table public.menus                enable row level security;
alter table public.menu_items           enable row level security;
alter table public.enquiries            enable row level security;
alter table public.enquiry_items        enable row level security;
alter table public.activity_log         enable row level security;

-- Profiles
create policy "Staff see the team; anyone sees themselves" on public.profiles
  for select to authenticated using (id = auth.uid() or public.has_role('editor'));
create policy "Edit own profile, or owner edits anyone" on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.has_role('owner'))
  with check (id = auth.uid() or public.has_role('owner'));

-- Media
create policy "Public can view media" on public.media
  for select to anon, authenticated using (true);
create policy "Editors upload media" on public.media
  for insert to authenticated with check (public.has_role('editor'));
create policy "Editors update media" on public.media
  for update to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));
create policy "Editors delete media" on public.media
  for delete to authenticated using (public.has_role('editor'));

-- Site settings
create policy "Public reads live settings" on public.site_settings
  for select to anon, authenticated using (true);
create policy "Admins update settings" on public.site_settings
  for update to authenticated using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "Admins manage settings drafts" on public.site_settings_draft
  for all to authenticated using (public.has_role('admin')) with check (public.has_role('admin'));

-- Categories and collections
create policy "Public reads visible categories" on public.categories
  for select to anon, authenticated using (is_visible or public.has_role('editor'));
create policy "Editors add categories" on public.categories
  for insert to authenticated with check (public.has_role('editor'));
create policy "Editors edit categories" on public.categories
  for update to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));
create policy "Admins delete categories" on public.categories
  for delete to authenticated using (public.has_role('admin'));

create policy "Public reads visible collections" on public.tags
  for select to anon, authenticated using (is_visible or public.has_role('editor'));
create policy "Editors add collections" on public.tags
  for insert to authenticated with check (public.has_role('editor'));
create policy "Editors edit collections" on public.tags
  for update to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));
create policy "Admins delete collections" on public.tags
  for delete to authenticated using (public.has_role('admin'));

-- Products
create policy "Public reads published products" on public.products
  for select to anon, authenticated using (status = 'published' or public.has_role('editor'));
create policy "Editors add products" on public.products
  for insert to authenticated with check (public.has_role('editor'));
create policy "Editors edit products" on public.products
  for update to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));
create policy "Admins delete products" on public.products
  for delete to authenticated using (public.has_role('admin'));

-- Product child tables: public sees rows of published products only
do $$
declare t text;
begin
  foreach t in array array['product_categories','product_tags','product_images','product_specs',
                           'product_price_options'] loop
    execute format($f$
      create policy "Public reads published product details" on public.%I
        for select to anon, authenticated using (
          public.has_role('editor') or exists (
            select 1 from public.products p
            where p.id = product_id and p.status = 'published'))
    $f$, t);
    execute format($f$
      create policy "Editors manage product details" on public.%I
        for all to authenticated
        using (public.has_role('editor')) with check (public.has_role('editor'))
    $f$, t);
  end loop;
end $$;

create policy "Editors manage product drafts" on public.product_drafts
  for all to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));

-- Pages
create policy "Public reads published pages" on public.pages
  for select to anon, authenticated using (status = 'published' or public.has_role('editor'));
create policy "Editors add pages" on public.pages
  for insert to authenticated with check (public.has_role('editor') and not is_system);
create policy "Editors edit pages" on public.pages
  for update to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));
create policy "Admins delete non-system pages" on public.pages
  for delete to authenticated using (public.has_role('admin') and not is_system);

create policy "Editors manage page drafts" on public.page_drafts
  for all to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));

-- Redirects
create policy "Public reads redirects" on public.redirects
  for select to anon, authenticated using (true);
create policy "Editors manage redirects" on public.redirects
  for all to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));

-- Navigation
create policy "Public reads menus" on public.menus
  for select to anon, authenticated using (true);
create policy "Admins manage menus" on public.menus
  for all to authenticated using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "Public reads visible menu items" on public.menu_items
  for select to anon, authenticated using (is_visible or public.has_role('editor'));
create policy "Admins manage menu items" on public.menu_items
  for all to authenticated using (public.has_role('admin')) with check (public.has_role('admin'));

-- Enquiries (no public read; public writes only through submit_enquiry)
create policy "Admins read enquiries" on public.enquiries
  for select to authenticated using (public.has_role('admin'));
create policy "Admins update enquiries" on public.enquiries
  for update to authenticated using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "Admins delete enquiries" on public.enquiries
  for delete to authenticated using (public.has_role('admin'));
create policy "Admins read enquiry items" on public.enquiry_items
  for select to authenticated using (public.has_role('admin'));
create policy "Admins delete enquiry items" on public.enquiry_items
  for delete to authenticated using (public.has_role('admin'));

-- Activity log
create policy "Staff record their own actions" on public.activity_log
  for insert to authenticated with check (public.has_role('editor') and actor_id = auth.uid());
create policy "Admins read activity" on public.activity_log
  for select to authenticated using (public.has_role('admin'));

-- ---------------------------------------------------------------------
-- 14. Table and function privileges (defence in depth on top of RLS)
-- ---------------------------------------------------------------------

revoke all on public.profiles, public.site_settings_draft, public.product_drafts,
              public.page_drafts, public.enquiries, public.enquiry_items,
              public.activity_log
  from anon;
revoke insert, update, delete on public.media, public.site_settings, public.categories,
              public.tags, public.products, public.product_categories, public.product_tags,
              public.product_images, public.product_specs, public.product_price_options,
              public.pages, public.redirects, public.menus, public.menu_items
  from anon;
grant select on public.media, public.site_settings, public.categories, public.tags,
                public.products, public.product_categories, public.product_tags,
                public.product_images, public.product_specs, public.product_price_options,
                public.pages, public.redirects, public.menus, public.menu_items
  to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage on sequence public.enquiry_ref_seq to authenticated;
grant usage, select on all sequences in schema public to authenticated;

revoke all on function public.submit_enquiry(jsonb)    from public;
revoke all on function public.publish_product(uuid)    from public;
revoke all on function public.publish_page(uuid)       from public;
revoke all on function public.publish_site_settings()  from public;
grant execute on function public.submit_enquiry(jsonb)   to anon, authenticated;
grant execute on function public.publish_product(uuid)   to authenticated;
grant execute on function public.publish_page(uuid)      to authenticated;
grant execute on function public.publish_site_settings() to authenticated;
grant execute on function public.has_role(public.app_role), public.current_app_role(),
                          public.search_products(text, text, text, numeric, numeric, text, int, int)
  to anon, authenticated;

-- ---------------------------------------------------------------------
-- 15. Image storage bucket (public read, staff write)
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760,
        array['image/jpeg','image/png','image/webp','image/gif','image/svg+xml','image/avif'])
on conflict (id) do nothing;

create policy "Editors upload files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and public.has_role('editor'));
create policy "Editors replace files" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and public.has_role('editor'))
  with check (bucket_id = 'media' and public.has_role('editor'));
create policy "Editors delete files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and public.has_role('editor'));

-- ---------------------------------------------------------------------
-- 16. Rows the site needs to exist (content itself is added in the admin)
-- ---------------------------------------------------------------------

insert into public.site_settings (id, data, published_at)
values (1, '{"site_name": "My Brand", "currency": "SGD"}', now());

insert into public.pages (slug, title, is_system, status, content, published_at, created_by, updated_by)
values ('home',    'Home',    true, 'published', '{"blocks": []}', now(), null, null),
       ('contact', 'Contact', true, 'published', '{"blocks": []}', now(), null, null),
       ('products', 'All Products', true, 'published', '{"blocks": []}', now(), null, null);

insert into public.menus (key, name)
values ('header', 'Main navigation'),
       ('footer', 'Footer links');

-- After you create your own login in Supabase (Phase 4), make yourself
-- the first owner by running this once with YOUR email:
--   update public.profiles set role = 'owner', is_active = true
--   where email = 'you@example.com';
