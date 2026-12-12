import type { CaseSummary } from "./cases";
import { fetchPublishedCases, publicClient } from "./cases.server";
import {
  casesForCompany,
  toCompany,
  toCompanySummary,
  type Company,
  type CompanySummary,
} from "./companies";

export async function fetchPublishedCompanies(): Promise<CompanySummary[]> {
  const { data, error } = await publicClient()
    .from("companies")
    .select("id, slug, name, logo_url, industry, stage, headquarters, founded_year, what_it_does")
    .eq("is_published", true)
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);
  return data.map(toCompanySummary);
}

export async function fetchCompanyProfile(
  slug: string,
): Promise<{ company: Company; cases: CaseSummary[] } | null> {
  const { data, error } = await publicClient()
    .from("companies")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const company = toCompany(data);
  return { company, cases: casesForCompany(company.name, await fetchPublishedCases()) };
}
