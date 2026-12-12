/**
 * SAMPLE DATA — rows for public.profiles, public.enquiries,
 * public.enquiry_items and public.activity_log.
 * PLACEHOLDER people and messages (example.com addresses), only so the admin
 * screens can be seen before the database is connected in Phase 4.
 * The first three accounts match the preview sign-in buttons (src/lib/auth.ts).
 */
import type { ActivityLogRow, EnquiryItemRow, EnquiryRow, ProfileRow } from "@/lib/types";
import { sampleId, SAMPLE_TIME } from "./ids";
import { sampleProducts } from "./products";
import { samplePageId } from "./pages";

const profile = (n: number, email: string, full_name: string, role: ProfileRow["role"], is_active = true): ProfileRow => ({
  id: sampleId("f4", n),
  email,
  full_name,
  role,
  is_active,
  created_at: SAMPLE_TIME,
  updated_at: SAMPLE_TIME,
});

export const sampleProfiles: ProfileRow[] = [
  profile(1, "owner@example.com", "Sample Owner", "owner"),
  profile(2, "admin@example.com", "Sample Admin", "admin"),
  profile(3, "editor@example.com", "Sample Editor", "editor"),
  // Signed up but not let in yet: an owner has to activate the account.
  profile(4, "new.person@example.com", "Sample New Person", "editor", false),
];

const enquiry = (n: number, row: Partial<EnquiryRow> & Pick<EnquiryRow, "name" | "email" | "message" | "status" | "created_at">): EnquiryRow => ({
  id: sampleId("f5", n),
  reference: `ENQ-${1000 + n}`,
  phone: null,
  company: null,
  budget: null,
  deadline: null,
  source_path: null,
  assigned_to: null,
  internal_notes: "",
  updated_at: row.created_at,
  ...row,
});

export const sampleEnquiries: EnquiryRow[] = [
  enquiry(3, {
    name: "Sample Customer C",
    email: "customer.c@example.com",
    phone: "+65 9000 0003",
    company: "Example Events Pte Ltd",
    message: "Hi, we need tote bags and T-shirts for a company event in January. Can you send a quote with silkscreen printing, 1 colour logo?",
    deadline: "2027-01-20",
    source_path: "/enquiry",
    status: "new",
    created_at: "2026-12-11T08:15:00Z",
  }),
  enquiry(2, {
    name: "Sample Customer B",
    email: "customer.b@example.com",
    phone: "+65 9000 0002",
    message: "Company: Example School\nQuantity: 300\n\nLooking for custom stickers for our school open house.",
    source_path: "/printing-services",
    status: "in_progress",
    assigned_to: sampleId("f4", 2),
    internal_notes: "Called on 10 Dec. Waiting for their artwork.",
    created_at: "2026-12-09T03:40:00Z",
  }),
  enquiry(1, {
    name: "Sample Customer A",
    email: "customer.a@example.com",
    message: "Subject: Visit\n\nCan I come by to see your polo shirt samples on Saturday?",
    source_path: "/contact",
    status: "closed",
    created_at: "2026-12-02T10:05:00Z",
  }),
];

export const sampleEnquiryItems: EnquiryItemRow[] = [
  { id: sampleId("f6", 1), enquiry_id: sampleId("f5", 3), product_id: sampleProducts[0]?.id ?? null, product_name: sampleProducts[0]?.name ?? "T-Shirt 1", quantity: 100, notes: "Black, sizes S–XL" },
  { id: sampleId("f6", 2), enquiry_id: sampleId("f5", 3), product_id: sampleProducts[1]?.id ?? null, product_name: sampleProducts[1]?.name ?? "T-Shirt 2", quantity: 100, notes: null },
];

const log = (n: number, actor: number, action: string, entity_type: string, entity_id: string | null, details: Record<string, unknown>, created_at: string): ActivityLogRow => ({
  id: n,
  actor_id: sampleId("f4", actor),
  action,
  entity_type,
  entity_id,
  details,
  created_at,
});

export const sampleActivity: ActivityLogRow[] = [
  log(6, 2, "update", "enquiry", sampleId("f5", 2), { label: "ENQ-1002", status: "in_progress" }, "2026-12-10T06:20:00Z"),
  log(5, 3, "publish", "page", samplePageId("faqs"), { label: "FAQs" }, "2026-12-08T09:00:00Z"),
  log(4, 3, "publish", "product", sampleProducts[0]?.id ?? null, { label: sampleProducts[0]?.name ?? "T-Shirt 1" }, "2026-12-05T04:30:00Z"),
  log(3, 2, "update", "settings", null, { label: "Site settings" }, "2026-12-04T02:10:00Z"),
  log(2, 1, "change_role", "user", sampleId("f4", 2), { label: "Sample Admin", role: "admin" }, "2026-12-01T09:30:00Z"),
  log(1, 1, "invite", "user", sampleId("f4", 3), { label: "Sample Editor" }, "2026-12-01T09:10:00Z"),
];
