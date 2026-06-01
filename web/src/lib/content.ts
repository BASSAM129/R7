import { createClient } from "@/lib/supabase/server";

export type ContentNavItem = { id: string; title: string; nav_label: string | null; slug: string; nav_order: number };

export type ContentPageRow = {
  id: string;
  title: string;
  slug: string;
  description: string;
  is_published: boolean;
};

export type ContentSectionRow = {
  id: string;
  page_id: string;
  type: "hero" | "rich_text" | "cards";
  title: string;
  order_index: number;
  is_enabled: boolean;
  content_json: unknown;
};

function isMissingTableError(error: unknown) {
  const e = error as { message?: string | null; code?: string | null } | null;
  const msg = String(e?.message ?? "").toLowerCase();
  const code = String(e?.code ?? "");
  return code === "42P01" || msg.includes("does not exist") || msg.includes("relation");
}

export async function getContentNav(isAdmin: boolean) {
  const supabase = await createClient();
  const q = supabase
    .from("content_pages")
    .select("id,title,nav_label,slug,nav_order,show_in_nav,is_published")
    .eq("show_in_nav", true)
    .order("nav_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (!isAdmin) q.eq("is_published", true);

  const { data, error } = await q;
  if (isMissingTableError(error)) return [];
  if (error) return [];

  return (data ?? []).map((r) => ({
    id: String((r as { id: string }).id),
    title: String((r as { title: string }).title),
    nav_label: (r as { nav_label?: string | null }).nav_label ?? null,
    slug: String((r as { slug: string }).slug),
    nav_order: Number((r as { nav_order?: number | null }).nav_order ?? 0),
  })) as ContentNavItem[];
}

export async function getContentPageBySlug(slug: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("content_pages")
    .select("id,title,slug,description,is_published")
    .eq("slug", slug)
    .maybeSingle();

  if (isMissingTableError(error)) return null;
  if (error) return null;
  if (!data) return null;

  return data as unknown as ContentPageRow;
}

export async function getContentSections(pageId: string, isAdmin: boolean) {
  const supabase = await createClient();
  const q = supabase
    .from("content_sections")
    .select("id,page_id,type,title,order_index,is_enabled,content_json")
    .eq("page_id", pageId)
    .order("order_index", { ascending: true })
    .order("created_at", { ascending: true });

  if (!isAdmin) q.eq("is_enabled", true);

  const { data, error } = await q;
  if (isMissingTableError(error)) return [];
  if (error) return [];

  return (data ?? []) as unknown as ContentSectionRow[];
}

