// Turns a pasted case (Company, Background, Problem, Key numbers, Competitors,
// Key learnings, Sources) into form values the owner reviews before saving.
import { DIFFICULTIES, type Competitor, type KeyNumber, type SourceLink } from "./cases";

export type ImportedCase = {
  title: string;
  company: string;
  industry: string;
  difficulty: string;
  background: string;
  problem: string;
  keyNumbers: KeyNumber[];
  competitors: Competitor[];
  keyLearnings: string[];
  sourceLinks: SourceLink[];
};

type Section = "background" | "problem" | "numbers" | "competitors" | "learnings" | "sources";

const SECTION_NAMES: Record<string, Section> = {
  background: "background",
  "case text": "background",
  problem: "problem",
  "the problem": "problem",
  decision: "problem",
  "the decision": "problem",
  "key numbers": "numbers",
  numbers: "numbers",
  competitors: "competitors",
  competition: "competitors",
  "key learnings": "learnings",
  learnings: "learnings",
  sources: "sources",
  "source links": "sources",
  source: "sources",
};

const FIELD_NAMES = ["title", "company", "industry", "difficulty"] as const;
type Field = (typeof FIELD_NAMES)[number];

const stripBullet = (line: string) => line.replace(/^\s*(?:[-*•–]|\d+[.)])\s+/, "").trim();

function parseNumber(line: string): KeyNumber | null {
  const text = stripBullet(line);
  if (!text || /^metric\s*[|\t:,-]?\s*(figure|value)$/i.test(text)) return null;
  const parts = text.split(/\t+|\s+\|\s+|\s*:\s+|\s+[–—-]\s+/);
  const label = (parts[0] ?? "").trim();
  const value = parts.slice(1).join(" ").trim();
  return { label, value };
}

function parseCompetitors(lines: string[]): Competitor[] {
  return lines
    .flatMap((line) => stripBullet(line).split(/[;,]/))
    .map((item) => item.trim().replace(/\.$/, ""))
    .filter(Boolean)
    .map((item) => {
      const match = /^(.*?)\s*\(([^)]*)\)$/.exec(item);
      const name = match?.[1]?.trim();
      return name ? { name, note: match?.[2]?.trim() ?? "" } : { name: item, note: "" };
    });
}

function parseSource(line: string): SourceLink | null {
  const text = stripBullet(line);
  if (!text) return null;
  const url = /https?:\/\/\S+/.exec(text)?.[0] ?? "";
  const label = text.replace(url, "").replace(/[\s:–—-]+$/, "").trim();
  return { label: label || url, url };
}

export function parseCaseText(input: string): ImportedCase {
  const fields: Record<Field, string> = { title: "", company: "", industry: "", difficulty: "" };
  const sections: Record<Section, string[]> = {
    background: [],
    problem: [],
    numbers: [],
    competitors: [],
    learnings: [],
    sources: [],
  };
  let current: Section | null = null;

  for (const raw of input.replace(/\r/g, "").split("\n")) {
    const line = raw.trim();

    const heading = /^([A-Za-z ]+?)\s*:?\s*$/.exec(line);
    const headingSection = heading?.[1] ? SECTION_NAMES[heading[1].toLowerCase()] : undefined;
    if (headingSection) {
      current = headingSection;
      continue;
    }

    // "Case 3: Meesho — Growth Strategy" opens a case with its title.
    const caseTitle = /^case\s*\d*\s*:\s*(.+)$/i.exec(line)?.[1];
    if (caseTitle && !current) {
      fields.title = caseTitle.trim();
      continue;
    }

    const labelled = /^([A-Za-z ]+?)\s*:\s*(.+)$/.exec(line);
    const label = labelled?.[1]?.toLowerCase() ?? "";
    const value = labelled?.[2]?.trim() ?? "";
    if (value) {
      const field = FIELD_NAMES.find((name) => name === label);
      if (field) {
        fields[field] = value;
        continue;
      }
      const inlineSection = SECTION_NAMES[label];
      if (inlineSection) {
        current = inlineSection;
        sections[current].push(value);
        continue;
      }
    }

    if (current) sections[current].push(raw);
    else if (line && !fields.title) fields.title = line;
  }

  const paragraphs = (lines: string[]) =>
    lines
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

  const difficulty =
    DIFFICULTIES.find((d) => d.toLowerCase() === fields.difficulty.toLowerCase()) ?? "Medium";

  return {
    title: fields.title || fields.company,
    company: fields.company,
    industry: fields.industry,
    difficulty,
    background: paragraphs(sections.background),
    problem: paragraphs(sections.problem),
    keyNumbers: sections.numbers.map(parseNumber).filter((n): n is KeyNumber => n !== null && n.label !== ""),
    competitors: parseCompetitors(sections.competitors),
    keyLearnings: sections.learnings.map(stripBullet).filter(Boolean),
    sourceLinks: sections.sources.map(parseSource).filter((s): s is SourceLink => s !== null),
  };
}
