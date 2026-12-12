import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getAdminMenu, getMenuChoices } from "@/lib/data/admin";
import { MenuEditor } from "@/components/admin/menu-editor";

export const metadata: Metadata = { title: "Edit menu" };

export default function EditMenuPage(props: PageProps<"/admin/navigation/[key]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-4xl animate-pulse rounded-[var(--radius-card)] bg-line/60" />}>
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
