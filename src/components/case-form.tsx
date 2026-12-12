import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { parseCaseText } from "@/lib/case-import";
import { DIFFICULTIES, slugify, type CaseStudy } from "@/lib/cases";

type Pair = { a: string; b: string };

const toPairs = <T,>(items: T[], pick: (item: T) => Pair): Pair[] => items.map(pick);
const filled = (pairs: Pair[]) => pairs.filter((p) => p.a.trim() || p.b.trim());

export function CaseForm({ existing }: { existing: CaseStudy | null }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState(existing?.title ?? "");
  const [company, setCompany] = useState(existing?.company ?? "");
  const [industry, setIndustry] = useState(existing?.industry ?? "");
  const [difficulty, setDifficulty] = useState(existing?.difficulty ?? "Medium");
  const [summary, setSummary] = useState(existing?.summary ?? "");
  const [background, setBackground] = useState(existing?.background ?? "");
  const [problem, setProblem] = useState(existing?.problem ?? "");
  const [isPublished, setIsPublished] = useState(existing?.isPublished ?? true);
  const [numbers, setNumbers] = useState<Pair[]>(
    toPairs(existing?.keyNumbers ?? [], (n) => ({ a: n.label, b: n.value })),
  );
  const [competitors, setCompetitors] = useState<Pair[]>(
    toPairs(existing?.competitors ?? [], (n) => ({ a: n.name, b: n.note })),
  );
  const [sources, setSources] = useState<Pair[]>(
    toPairs(existing?.sourceLinks ?? [], (n) => ({ a: n.label, b: n.url })),
  );
  const [learnings, setLearnings] = useState((existing?.keyLearnings ?? []).join("\n"));

  const [importText, setImportText] = useState("");

  function fillFromImport() {
    const parsed = parseCaseText(importText);
    setTitle(parsed.title);
    setCompany(parsed.company);
    setIndustry(parsed.industry);
    setDifficulty(parsed.difficulty);
    setBackground(parsed.background);
    setProblem(parsed.problem);
    setNumbers(parsed.keyNumbers.map((n) => ({ a: n.label, b: n.value })));
    setCompetitors(parsed.competitors.map((n) => ({ a: n.name, b: n.note })));
    setSources(parsed.sourceLinks.map((n) => ({ a: n.label, b: n.url })));
    setLearnings(parsed.keyLearnings.join("\n"));
    toast.success("Form filled. Review it below, then save.");
  }

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-cases"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-case"] }),
      queryClient.invalidateQueries({ queryKey: ["cases"] }),
      queryClient.invalidateQueries({ queryKey: ["case"] }),
    ]);
  };

  const save = useMutation({
    mutationFn: async () => {
      const values = {
        title: title.trim(),
        company: company.trim(),
        industry: industry.trim(),
        difficulty,
        summary: summary.trim(),
        background: background.trim(),
        problem: problem.trim(),
        is_published: isPublished,
        key_numbers: filled(numbers).map((p) => ({ label: p.a.trim(), value: p.b.trim() })),
        competitors: filled(competitors).map((p) => ({ name: p.a.trim(), note: p.b.trim() })),
        source_links: filled(sources).map((p) => ({ label: p.a.trim(), url: p.b.trim() })),
        key_learnings: learnings
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
      };
      if (existing) {
        const { error } = await supabase.from("cases").update(values).eq("id", existing.id);
        if (error) throw new Error(error.message);
        return;
      }
      const slug = slugify(values.title);
      const first = await supabase.from("cases").insert({ ...values, slug });
      if (!first.error) return;
      // Same web address already used by another case: add a short suffix.
      if (first.error.code !== "23505") throw new Error(first.error.message);
      const retry = await supabase
        .from("cases")
        .insert({ ...values, slug: `${slug}-${Date.now().toString(36).slice(-4)}` });
      if (retry.error) throw new Error(retry.error.message);
    },
    onSuccess: async () => {
      await invalidate();
      toast.success(existing ? "Case saved" : "Case added");
      void navigate({ to: "/admin" });
    },
    onError: () => toast.error("The case could not be saved. Please try again."),
  });

  const remove = useMutation({
    mutationFn: async () => {
      if (!existing) return;
      const { error } = await supabase.from("cases").delete().eq("id", existing.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await invalidate();
      toast.success("Case deleted");
      void navigate({ to: "/admin" });
    },
    onError: () => toast.error("The case could not be deleted."),
  });

  return (
    <form
      className="space-y-7"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <div>
        <Link to="/admin" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" />
          Your cases
        </Link>
        <h1 className="mt-2 font-display text-4xl text-foreground">
          {existing ? "Edit case" : "Add a case"}
        </h1>
      </div>

      {!existing && (
        <section className="rounded-xl border border-dashed border-primary/40 bg-accent/40 p-4">
          <Label htmlFor="bulk-import" className="text-base">
            Bulk import
          </Label>
          <p className="mt-1 text-sm text-muted-foreground">
            Paste a case with these headings, each on its own line: Company, Background, Problem,
            Key numbers, Competitors, Key learnings, Sources. Nothing is saved until you press Add
            case.
          </p>
          <Textarea
            id="bulk-import"
            rows={6}
            className="mt-3 bg-card"
            placeholder={"Company: Acme\nIndustry: Retail\nDifficulty: Medium\nBackground\n…\nProblem\n…\nKey numbers\nRevenue: ₹100 crore\nCompetitors\n…\nKey learnings\n…\nSources\n…"}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
          />
          <Button
            type="button"
            variant="secondary"
            className="mt-3"
            disabled={!importText.trim()}
            onClick={fillFromImport}
          >
            Fill the form
          </Button>
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" id="title" className="sm:col-span-2">
          <Input id="title" required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Company" id="company">
          <Input id="company" required maxLength={120} value={company} onChange={(e) => setCompany(e.target.value)} />
        </Field>
        <Field label="Industry" id="industry">
          <Input id="industry" required maxLength={120} value={industry} onChange={(e) => setIndustry(e.target.value)} />
        </Field>
        <Field label="Difficulty" id="difficulty">
          <Select value={difficulty} onValueChange={setDifficulty}>
            <SelectTrigger id="difficulty">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DIFFICULTIES.map((d) => (
                <SelectItem key={d} value={d}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <div className="flex items-center gap-3 sm:pt-6">
          <Switch id="published" checked={isPublished} onCheckedChange={setIsPublished} />
          <Label htmlFor="published">Visible to visitors</Label>
        </div>
        <Field label="One-line summary (shown on the card)" id="summary" className="sm:col-span-2">
          <Input id="summary" maxLength={240} value={summary} onChange={(e) => setSummary(e.target.value)} />
        </Field>
        <Field label="Case text: background" id="background" className="sm:col-span-2">
          <Textarea id="background" rows={12} value={background} onChange={(e) => setBackground(e.target.value)} />
        </Field>
        <Field label="Case text: the problem to solve" id="problem" className="sm:col-span-2">
          <Textarea id="problem" rows={5} value={problem} onChange={(e) => setProblem(e.target.value)} />
        </Field>
      </div>

      <PairList title="Key numbers" addLabel="Add number" aLabel="What it measures" bLabel="Value" pairs={numbers} onChange={setNumbers} />
      <PairList title="Competitors" addLabel="Add competitor" aLabel="Name" bLabel="Short note (optional)" pairs={competitors} onChange={setCompetitors} />
      <PairList title="Sources" addLabel="Add source" aLabel="Name" bLabel="Link (optional)" pairs={sources} onChange={setSources} />

      <Field label="Key learnings (one per line)" id="learnings">
        <Textarea id="learnings" rows={8} value={learnings} onChange={(e) => setLearnings(e.target.value)} />
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "Saving…" : existing ? "Save changes" : "Add case"}
        </Button>
        {existing && (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            disabled={remove.isPending}
            onClick={() => {
              if (window.confirm("Delete this case for good?")) remove.mutate();
            }}
          >
            <Trash2 />
            Delete case
          </Button>
        )}
      </div>
    </form>
  );
}

export function Field({
  label,
  id,
  className,
  children,
}: {
  label: string;
  id: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

export function PairList({
  title,
  addLabel,
  aLabel,
  bLabel,
  pairs,
  onChange,
}: {
  title: string;
  addLabel: string;
  aLabel: string;
  bLabel: string;
  pairs: Pair[];
  onChange: (pairs: Pair[]) => void;
}) {
  const update = (index: number, patch: Partial<Pair>) =>
    onChange(pairs.map((pair, i) => (i === index ? { ...pair, ...patch } : pair)));

  return (
    <fieldset>
      <legend className="text-sm font-medium text-foreground">{title}</legend>
      <div className="mt-2 space-y-2">
        {pairs.map((pair, index) => (
          // Rows have no stable id; the list only changes through this form.
          // eslint-disable-next-line react/no-array-index-key
          <div key={index} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
            <Input aria-label={`${title}: ${aLabel}`} placeholder={aLabel} value={pair.a} onChange={(e) => update(index, { a: e.target.value })} />
            <Input aria-label={`${title}: ${bLabel}`} placeholder={bLabel} value={pair.b} onChange={(e) => update(index, { b: e.target.value })} />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove row from ${title}`}
              onClick={() => onChange(pairs.filter((_, i) => i !== index))}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
      </div>
      <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => onChange([...pairs, { a: "", b: "" }])}>
        <Plus />
        {addLabel}
      </Button>
    </fieldset>
  );
}
