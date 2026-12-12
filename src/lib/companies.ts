import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

export const STAGES = [
  "Bootstrapped",
  "Early stage",
  "Growth stage",
  "Late stage",
  "Public",
  "Acquired",
  "Closed",
] as const;

export type FundingRound = { label: string; value: string };
export type CompanyCompetitor = { name: string; note: string };
export type CompanySource = { title: string; url: string; published: string };

export type CompanySummary = {
  id: string;
  slug: string;
  name: string;
  logoUrl: string;
  industry: string;
  stage: string | null;
  headquarters: string;
  foundedYear: number | null;
  whatItDoes: string;
};

export type Company = CompanySummary & {
  website: string;
  founders: string[];
  customers: string;
  revenueModel: string;
  products: string[];
  fundingHistory: FundingRound[];
  investors: string[];
  revenueInfo: string;
  revenueSourceUrl: string;
  acquisitions: string[];
  milestones: string[];
  competitors: CompanyCompetitor[];
  advantages: string[];
  positioning: string;
  strengths: string[];
  weaknesses: string[];
  risks: string[];
  opportunities: string[];
  sources: CompanySource[];
  lastResearchedOn: string | null;
  isPublished: boolean;
};

export type CompanyRow = Database["public"]["Tables"]["companies"]["Row"];
export type CompanySummaryRow = Pick<
  CompanyRow,
  | "id"
  | "slug"
  | "name"
  | "logo_url"
  | "industry"
  | "stage"
  | "headquarters"
  | "founded_year"
  | "what_it_does"
>;

const strings = z.array(z.string());
const fundingSchema = z.array(z.object({ label: z.string(), value: z.string() }));
const competitorsSchema = z.array(z.object({ name: z.string(), note: z.string() }));
const sourcesSchema = z.array(
  z.object({ title: z.string(), url: z.string(), published: z.string() }),
);

function parseList<T>(schema: z.ZodType<T[]>, value: unknown): T[] {
  const result = schema.safeParse(value);
  return result.success ? result.data : [];
}

export function toCompanySummary(row: CompanySummaryRow): CompanySummary {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    logoUrl: row.logo_url,
    industry: row.industry,
    stage: row.stage,
    headquarters: row.headquarters,
    foundedYear: row.founded_year,
    whatItDoes: row.what_it_does,
  };
}

export function toCompany(row: CompanyRow): Company {
  return {
    ...toCompanySummary(row),
    website: row.website,
    founders: parseList(strings, row.founders),
    customers: row.customers,
    revenueModel: row.revenue_model,
    products: parseList(strings, row.products),
    fundingHistory: parseList(fundingSchema, row.funding_history),
    investors: parseList(strings, row.investors),
    revenueInfo: row.revenue_info,
    revenueSourceUrl: row.revenue_source_url,
    acquisitions: parseList(strings, row.acquisitions),
    milestones: parseList(strings, row.milestones),
    competitors: parseList(competitorsSchema, row.competitors),
    advantages: parseList(strings, row.advantages),
    positioning: row.positioning,
    strengths: parseList(strings, row.strengths),
    weaknesses: parseList(strings, row.weaknesses),
    risks: parseList(strings, row.risks),
    opportunities: parseList(strings, row.opportunities),
    sources: parseList(sourcesSchema, row.sources),
    lastResearchedOn: row.last_researched_on,
    isPublished: row.is_published,
  };
}

/** Only http(s) links are ever rendered as links. */
export function isWebLink(url: string): boolean {
  return /^https?:\/\/\S+\.\S+$/i.test(url.trim());
}

/** "example.com" becomes "https://example.com"; anything else is left as typed. */
export function normalizeUrl(url: string): string {
  const value = url.trim();
  if (!value || /^https?:\/\//i.test(value)) return value;
  return /^\S+\.\S+$/.test(value) ? `https://${value}` : value;
}

/** Rule: revenue information is only stored when it carries a source link. */
export function revenueProblem(revenueInfo: string, sourceUrl: string): string | null {
  if (!revenueInfo.trim()) return null;
  return isWebLink(normalizeUrl(sourceUrl))
    ? null
    : "Revenue needs a source link. Add the link, or leave revenue empty.";
}

export type CompanyFilters = { q: string; industry: string; stage: string };

export function filterCompanies<T extends Pick<CompanySummary, "name" | "industry" | "stage">>(
  companies: T[],
  filters: CompanyFilters,
): T[] {
  const q = filters.q.trim().toLowerCase();
  return companies.filter(
    (c) =>
      (!q || c.name.toLowerCase().includes(q)) &&
      (!filters.industry || c.industry === filters.industry) &&
      (!filters.stage || c.stage === filters.stage),
  );
}

/** Cases about a company: the case's company text mentions the company name. */
export function casesForCompany<T extends { company: string }>(name: string, cases: T[]): T[] {
  const needle = name.trim().toLowerCase();
  if (!needle) return [];
  return cases.filter((c) => c.company.toLowerCase().includes(needle));
}

export function formatDate(value: string): string {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
