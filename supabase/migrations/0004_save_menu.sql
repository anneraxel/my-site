-- =====================================================================
--  0004: save a whole menu (header, footer or side panel) in one go.
--
--  The admin "Menus & footer" screen sends the full list of items as a
--  tree (up to three levels). This replaces the menu's items in ONE
--  transaction: if anything is wrong, nothing changes, so a menu is never
--  left half-saved. Existing items keep their id.
--
--  Runs as the signed-in person (not as a superuser), so the Row Level
--  Security rule "Admins manage menu items" still applies, and it checks
--  the admin role itself too.
--
--  Safe to run more than once.
-- =====================================================================

-- One level of the tree (called for each level, parents before children).
create or replace function public.save_menu_level(p_menu_id uuid, p_parent_id uuid, p_items jsonb, p_depth int)
returns void language plpgsql set search_path = '' as $$
declare
  it   jsonb;
  n    bigint;
  v_id uuid;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    return;
  end if;
  if p_depth > 3 then
    raise exception 'Menus can be at most three levels deep' using errcode = '22023';
  end if;

  for it, n in select value, ordinality from jsonb_array_elements(p_items) with ordinality loop
    v_id := coalesce(nullif(it ->> 'id', '')::uuid, gen_random_uuid());
    insert into public.menu_items (
      id, menu_id, parent_id, label, description, link_type, url,
      page_id, category_id, tag_id, product_id, image_id, icon,
      open_in_new_tab, is_visible, position
    ) values (
      v_id, p_menu_id, p_parent_id,
      it ->> 'label',
      nullif(it ->> 'description', ''),
      it ->> 'link_type',
      nullif(it ->> 'url', ''),
      nullif(it ->> 'page_id', '')::uuid,
      nullif(it ->> 'category_id', '')::uuid,
      nullif(it ->> 'tag_id', '')::uuid,
      nullif(it ->> 'product_id', '')::uuid,
      nullif(it ->> 'image_id', '')::uuid,
      nullif(it ->> 'icon', ''),
      coalesce((it ->> 'open_in_new_tab')::boolean, false),
      coalesce((it ->> 'is_visible')::boolean, true),
      (n - 1)::int
    );
    perform public.save_menu_level(p_menu_id, v_id, it -> 'children', p_depth + 1);
  end loop;
end $$;

create or replace function public.save_menu(p_menu_id uuid, p_items jsonb)
returns void language plpgsql set search_path = '' as $$
begin
  if not public.has_role('admin') then
    raise exception 'You do not have permission to change menus' using errcode = '42501';
  end if;
  if not exists (select 1 from public.menus where id = p_menu_id) then
    raise exception 'This menu could not be found' using errcode = '22023';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'The menu items are missing' using errcode = '22023';
  end if;

  -- Remove the old items (sub-items go with their parent), then add the new list.
  delete from public.menu_items where menu_id = p_menu_id;
  perform public.save_menu_level(p_menu_id, null, p_items, 1);

  update public.menus set updated_at = now() where id = p_menu_id;
  insert into public.activity_log (action, entity_type, entity_id) values ('update', 'menu', p_menu_id);
end $$;

revoke execute on function public.save_menu_level(uuid, uuid, jsonb, int) from public, anon;
revoke execute on function public.save_menu(uuid, jsonb) from public, anon;
grant execute on function public.save_menu_level(uuid, uuid, jsonb, int) to authenticated;
grant execute on function public.save_menu(uuid, jsonb) to authenticated;

-- Tell Supabase's web API to notice the new functions straight away.
notify pgrst, 'reload schema';
