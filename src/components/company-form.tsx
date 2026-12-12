import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Field, PairList } from "@/components/case-form";
import { CompanyLogo } from "@/components/company-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { slugify } from "@/lib/cases";
import {
  normalizeUrl,
  revenueProblem,
  STAGES,
  type Company,
  type CompanySource,
} from "@/lib/companies";

type Pair = { a: string; b: string };
const NO_STAGE = "none";

const toLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
const filled = (pairs: Pair[]) => pairs.filter((p) => p.a.trim() || p.b.trim());
const today = () => new Date().toISOString().slice(0, 10);

function startingText(c: Company | null) {
  return {
    name: c?.name ?? "",
    logoUrl: c?.logoUrl ?? "",
    foundedYear: c?.foundedYear ? String(c.foundedYear) : "",
    headquarters: c?.headquarters ?? "",
    industry: c?.industry ?? "",
    website: c?.website ?? "",
    founders: (c?.founders ?? []).join("\n"),
    whatItDoes: c?.whatItDoes ?? "",
    customers: c?.customers ?? "",
    revenueModel: c?.revenueModel ?? "",
    products: (c?.products ?? []).join("\n"),
    investors: (c?.investors ?? []).join("\n"),
    revenueInfo: c?.revenueInfo ?? "",
    revenueSourceUrl: c?.revenueSourceUrl ?? "",
    acquisitions: (c?.acquisitions ?? []).join("\n"),
    milestones: (c?.milestones ?? []).join("\n"),
    advantages: (c?.advantages ?? []).join("\n"),
    positioning: c?.positioning ?? "",
    strengths: (c?.strengths ?? []).join("\n"),
    weaknesses: (c?.weaknesses ?? []).join("\n"),
    risks: (c?.risks ?? []).join("\n"),
    opportunities: (c?.opportunities ?? []).join("\n"),
    lastResearchedOn: c?.lastResearchedOn ?? "",
  };
}
type TextKey = keyof ReturnType<typeof startingText>;

export function CompanyForm({ existing }: { existing: Company | null }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [text, setText] = useState(() => startingText(existing));
  const [stage, setStage] = useState(existing?.stage ?? NO_STAGE);
  const [isPublished, setIsPublished] = useState(existing?.isPublished ?? true);
  const [funding, setFunding] = useState<Pair[]>(
    (existing?.fundingHistory ?? []).map((n) => ({ a: n.label, b: n.value })),
  );
  const [competitors, setCompetitors] = useState<Pair[]>(
    (existing?.competitors ?? []).map((n) => ({ a: n.name, b: n.note })),
  );
  const [sources, setSources] = useState<CompanySource[]>(existing?.sources ?? []);

  const set = (key: TextKey, value: string) => setText((prev) => ({ ...prev, [key]: value }));

  // Industries already in use, offered as suggestions so categories stay consistent.
  const { data: industries } = useQuery({
    queryKey: ["admin-companies", "industries"],
    queryFn: async () => {
      const { data, error } = await supabase.from("companies").select("industry");
      if (error) throw new Error(error.message);
      return [...new Set(data.map((row) => row.industry).filter(Boolean))].sort();
    },
  });

  const invalidate = () =>
    Promise.all(
      ["admin-companies", "admin-company", "companies", "company"].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] }),
      ),
    );

  const save = useMutation({
    mutationFn: async () => {
      const problem = revenueProblem(text.revenueInfo, text.revenueSourceUrl);
      if (problem) throw new Error(problem);
      const year = text.foundedYear.trim() ? Number(text.foundedYear) : null;
      if (year !== null && (!Number.isInteger(year) || year < 1500 || year > new Date().getFullYear())) {
        throw new Error("Founded year does not look right.");
      }
      const values = {
        name: text.name.trim(),
        logo_url: normalizeUrl(text.logoUrl),
        founded_year: year,
        headquarters: text.headquarters.trim(),
        industry: text.industry.trim(),
        stage: stage === NO_STAGE ? null : stage,
        website: normalizeUrl(text.website),
        founders: toLines(text.founders),
        what_it_does: text.whatItDoes.trim(),
        customers: text.customers.trim(),
        revenue_model: text.revenueModel.trim(),
        products: toLines(text.products),
        funding_history: filled(funding).map((p) => ({ label: p.a.trim(), value: p.b.trim() })),
        investors: toLines(text.investors),
        revenue_info: text.revenueInfo.trim(),
        revenue_source_url: text.revenueInfo.trim() ? normalizeUrl(text.revenueSourceUrl) : "",
        acquisitions: toLines(text.acquisitions),
        milestones: toLines(text.milestones),
        competitors: filled(competitors).map((p) => ({ name: p.a.trim(), note: p.b.trim() })),
        advantages: toLines(text.advantages),
        positioning: text.positioning.trim(),
        strengths: toLines(text.strengths),
        weaknesses: toLines(text.weaknesses),
        risks: toLines(text.risks),
        opportunities: toLines(text.opportunities),
        sources: sources
          .filter((s) => s.title.trim() || s.url.trim())
          .map((s) => ({ title: s.title.trim(), url: normalizeUrl(s.url), published: s.published })),
        last_researched_on: text.lastResearchedOn || null,
        is_published: isPublished,
      };
      if (existing) {
        const { error } = await supabase.from("companies").update(values).eq("id", existing.id);
        if (error) throw new Error("The company could not be saved. Please try again.");
        return;
      }
      const slug = slugify(values.name);
      const first = await supabase.from("companies").insert({ ...values, slug });
      if (!first.error) return;
      // Same web address already used by another company: add a short suffix.
      if (first.error.code === "23505") {
        const retry = await supabase
          .from("companies")
          .insert({ ...values, slug: `${slug}-${Date.now().toString(36).slice(-4)}` });
        if (!retry.error) return;
      }
      throw new Error("The company could not be saved. Please try again.");
    },
    onSuccess: async () => {
      await invalidate();
      toast.success(existing ? "Company saved" : "Company added");
      void navigate({ to: "/admin/companies" });
    },
    onError: (error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: async () => {
      if (!existing) return;
      const { error } = await supabase.from("companies").delete().eq("id", existing.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await invalidate();
      toast.success("Company deleted");
      void navigate({ to: "/admin/companies" });
    },
    onError: () => toast.error("The company could not be deleted."),
  });

  const input = (key: TextKey, props: React.ComponentProps<typeof Input> = {}) => (
    <Input id={key} value={text[key]} onChange={(e) => set(key, e.target.value)} {...props} />
  );
  const area = (key: TextKey, rows = 4) => (
    <Textarea id={key} rows={rows} value={text[key]} onChange={(e) => set(key, e.target.value)} />
  );
  const updateSource = (index: number, patch: Partial<CompanySource>) =>
    setSources(sources.map((s, i) => (i === index ? { ...s, ...patch } : s)));

  return (
    <form
      className="space-y-8"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <div>
        <Link
          to="/admin/companies"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Your companies
        </Link>
        <h1 className="mt-2 font-display text-4xl text-foreground">
          {existing ? "Edit company" : "Add a company"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Leave a field empty when you have no reliable source for it. Visitors see it as "Not
          available yet".
        </p>
      </div>

      <Group title="Company overview">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company name" id="name">
            {input("name", { required: true, maxLength: 120 })}
          </Field>
          <Field label="Industry (category)" id="industry">
            {input("industry", { maxLength: 120, list: "industry-options" })}
            <datalist id="industry-options">
              {(industries ?? []).map((i) => (
                <option key={i} value={i} />
              ))}
            </datalist>
          </Field>
          <Field label="Company stage" id="stage">
            <Select value={stage} onValueChange={setStage}>
              <SelectTrigger id="stage" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_STAGE}>Not available</SelectItem>
                {STAGES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Founded year" id="foundedYear">
            {input("foundedYear", { type: "number", inputMode: "numeric", min: 1500, max: 2100 })}
          </Field>
          <Field label="Headquarters" id="headquarters">
            {input("headquarters", { maxLength: 160 })}
          </Field>
          <Field label="Website" id="website">
            {input("website", { maxLength: 300, placeholder: "example.com" })}
          </Field>
          <Field label="Logo image link" id="logoUrl" className="sm:col-span-2">
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
              <CompanyLogo key={text.logoUrl} name={text.name} logoUrl={normalizeUrl(text.logoUrl)} className="size-10" />
              {input("logoUrl", { maxLength: 500, placeholder: "Link to a logo image (optional)" })}
            </div>
          </Field>
          <Field label="Founders (one per line)" id="founders" className="sm:col-span-2">
            {area("founders", 3)}
          </Field>
          <div className="flex items-center gap-3">
            <Switch id="company-published" checked={isPublished} onCheckedChange={setIsPublished} />
            <Label htmlFor="company-published">Visible to visitors</Label>
          </div>
        </div>
      </Group>

      <Group title="Business model">
        <div className="grid gap-4">
          <Field label="What the company does" id="whatItDoes">
            {area("whatItDoes")}
          </Field>
          <Field label="Who its customers are" id="customers">
            {area("customers", 3)}
          </Field>
          <Field label="How it generates revenue" id="revenueModel">
            {area("revenueModel", 3)}
          </Field>
          <Field label="Main products and services (one per line)" id="products">
            {area("products")}
          </Field>
        </div>
      </Group>

      <Group title="Financials and growth">
        <div className="grid gap-5">
          <PairList
            title="Funding history"
            addLabel="Add round"
            aLabel="Round and date"
            bLabel="Amount"
            pairs={funding}
            onChange={setFunding}
          />
          <Field label="Investors (one per line)" id="investors">
            {area("investors", 3)}
          </Field>
          <div className="grid gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-2">
            <Field label="Revenue information" id="revenueInfo">
              {area("revenueInfo", 2)}
            </Field>
            <Field label="Source link for revenue (required with revenue)" id="revenueSourceUrl">
              {input("revenueSourceUrl", { maxLength: 500, placeholder: "https://…" })}
            </Field>
          </div>
          <Field label="Acquisitions (one per line)" id="acquisitions">
            {area("acquisitions", 3)}
          </Field>
          <Field label="Important growth milestones (one per line)" id="milestones">
            {area("milestones")}
          </Field>
        </div>
      </Group>

      <Group title="Competitive landscape">
        <div className="grid gap-5">
          <PairList
            title="Main competitors"
            addLabel="Add competitor"
            aLabel="Name"
            bLabel="Short note (optional)"
            pairs={competitors}
            onChange={setCompetitors}
          />
          <Field label="Competitive advantages (one per line)" id="advantages">
            {area("advantages", 3)}
          </Field>
          <Field label="Market positioning" id="positioning">
            {area("positioning", 3)}
          </Field>
        </div>
      </Group>

      <Group title="Business analysis">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Strengths (one per line)" id="strengths">
            {area("strengths")}
          </Field>
          <Field label="Weaknesses (one per line)" id="weaknesses">
            {area("weaknesses")}
          </Field>
          <Field label="Risks (one per line)" id="risks">
            {area("risks")}
          </Field>
          <Field label="Growth opportunities (one per line)" id="opportunities">
            {area("opportunities")}
          </Field>
        </div>
      </Group>

      <Group title="Research references">
        <div className="space-y-3">
          {sources.map((source, index) => (
            // Rows have no stable id; the list only changes through this form.
            // eslint-disable-next-line react/no-array-index-key
            <div key={index} className="grid gap-2 rounded-xl border border-border bg-card p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_10.5rem_auto]">
              <Input
                aria-label="Source title"
                placeholder="Source title"
                value={source.title}
                onChange={(e) => updateSource(index, { title: e.target.value })}
              />
              <Input
                aria-label="Source link"
                placeholder="Link"
                value={source.url}
                onChange={(e) => updateSource(index, { url: e.target.value })}
              />
              <Input
                type="date"
                aria-label="Publication date (optional)"
                value={source.published}
                onChange={(e) => updateSource(index, { published: e.target.value })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove source"
                onClick={() => setSources(sources.filter((_, i) => i !== index))}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSources([...sources, { title: "", url: "", published: "" }])}
          >
            <Plus />
            Add source
          </Button>
        </div>
        <div className="mt-5 grid max-w-md grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
          <Field label="Last researched date" id="lastResearchedOn">
            {input("lastResearchedOn", { type: "date" })}
          </Field>
          <Button type="button" variant="secondary" onClick={() => set("lastResearchedOn", today())}>
            Set to today
          </Button>
        </div>
      </Group>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "Saving…" : existing ? "Save changes" : "Add company"}
        </Button>
        {existing && (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            disabled={remove.isPending}
            onClick={() => {
              if (window.confirm("Delete this company for good?")) remove.mutate();
            }}
          >
            <Trash2 />
            Delete company
          </Button>
        )}
      </div>
    </form>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border pt-6">
      <h2 className="font-display text-2xl text-foreground">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}
