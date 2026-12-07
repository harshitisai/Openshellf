import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

export const DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export type KeyNumber = { label: string; value: string };
export type Competitor = { name: string; note: string };
export type SourceLink = { label: string; url: string };

export type CaseSummary = {
  id: string;
  slug: string;
  title: string;
  company: string;
  industry: string;
  difficulty: string;
  summary: string;
};

export type CaseStudy = CaseSummary & {
  background: string;
  problem: string;
  keyNumbers: KeyNumber[];
  competitors: Competitor[];
  sourceLinks: SourceLink[];
  keyLearnings: string[];
  isPublished: boolean;
};

export type CaseRow = Database["public"]["Tables"]["cases"]["Row"];

const keyNumbersSchema = z.array(z.object({ label: z.string(), value: z.string() }));
const competitorsSchema = z.array(z.object({ name: z.string(), note: z.string() }));
const sourceLinksSchema = z.array(z.object({ label: z.string(), url: z.string() }));

function parseList<T>(schema: z.ZodType<T[]>, value: unknown): T[] {
  const result = schema.safeParse(value);
  return result.success ? result.data : [];
}

export function toCaseStudy(row: CaseRow): CaseStudy {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    company: row.company,
    industry: row.industry,
    difficulty: row.difficulty,
    summary: row.summary,
    background: row.background,
    problem: row.problem,
    keyNumbers: parseList(keyNumbersSchema, row.key_numbers),
    competitors: parseList(competitorsSchema, row.competitors),
    sourceLinks: parseList(sourceLinksSchema, row.source_links),
    keyLearnings: parseList(z.array(z.string()), row.key_learnings),
    isPublished: row.is_published,
  };
}

export function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "case";
}

/** The case as plain text: the only case knowledge the AI chats are given. */
export function caseToText(c: CaseStudy): string {
  const lines = [
    `Title: ${c.title}`,
    `Company: ${c.company}`,
    `Industry: ${c.industry}`,
    `Difficulty: ${c.difficulty}`,
    "",
    "BACKGROUND",
    c.background,
    "",
    "PROBLEM",
    c.problem,
    "",
    "KEY NUMBERS",
    ...(c.keyNumbers.length
      ? c.keyNumbers.map((n) => `- ${n.label}: ${n.value}`)
      : ["(none given)"]),
    "",
    "COMPETITORS",
    ...(c.competitors.length
      ? c.competitors.map((n) => (n.note ? `- ${n.name}: ${n.note}` : `- ${n.name}`))
      : ["(none given)"]),
    "",
    "KEY LEARNINGS (the case author's takeaways)",
    ...(c.keyLearnings.length ? c.keyLearnings.map((n) => `- ${n}`) : ["(none given)"]),
  ];
  return lines.join("\n");
}
