import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { toCaseStudy, type CaseStudy, type CaseSummary } from "./cases";

// Public, read-only client: only published cases are visible through it.
export function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Backend is not configured");
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export async function fetchPublishedCases(): Promise<CaseSummary[]> {
  const { data, error } = await publicClient()
    .from("cases")
    .select("id, slug, title, company, industry, difficulty, summary")
    .eq("is_published", true)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}

export async function fetchCaseBySlug(slug: string): Promise<CaseStudy | null> {
  const { data, error } = await publicClient()
    .from("cases")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toCaseStudy(data) : null;
}

export async function fetchCaseById(id: string): Promise<CaseStudy | null> {
  const { data, error } = await publicClient()
    .from("cases")
    .select("*")
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toCaseStudy(data) : null;
}
