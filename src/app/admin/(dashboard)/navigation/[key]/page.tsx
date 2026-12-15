import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getAdminMenu, getMenuChoices } from "@/lib/data/admin";
import { MenuEditor } from "@/components/admin/menu-editor";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Edit menu" };

export default function EditMenuPage(props: PageProps<"/admin/navigation/[key]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius-card)] bg-line/60" />}>
      <EditMenu params={props.params} />
    </Suspense>
  );
}

async function EditMenu({ params }: Pick<PageProps<"/admin/navigation/[key]">, "params">) {
  const { key } = await params;
  if (!/^[a-z]{1,30}$/.test(key)) notFound();
  const [, menu, choices] = await Promise.all([requireRole("admin"), getAdminMenu(key), getMenuChoices()]);
  if (!menu) notFound();
  return <MenuEditor key={menu.id} menuId={menu.id} menuKey={menu.key} name={menu.name} initial={menu.items} choices={choices} />;
}
