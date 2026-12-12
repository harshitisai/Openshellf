import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/brand";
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
import { listCompanies } from "@/lib/companies.functions";
import { filterCompanies } from "@/lib/companies";

const companiesQuery = queryOptions({ queryKey: ["companies"], queryFn: () => listCompanies() });

type DirectorySearch = { q?: string; industry?: string; stage?: string };
const ALL = "all";

export const Route = createFileRoute("/companies/")({
  validateSearch: (search: Record<string, unknown>): DirectorySearch => {
    const out: DirectorySearch = {};
    const q = search["q"];
    const industry = search["industry"];
    const stage = search["stage"];
    if (typeof q === "string" && q) out.q = q.slice(0, 80);
    if (typeof industry === "string" && industry) out.industry = industry;
    if (typeof stage === "string" && stage) out.stage = stage;
    return out;
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(companiesQuery),
  head: () => ({
    meta: [
      { title: "Company directory — OpenShelf" },
      {
        name: "description",
        content:
          "Search sourced company profiles: business model, funding, competitors, strengths and risks.",
      },
      { property: "og:title", content: "Company directory — OpenShelf" },
      {
        property: "og:description",
        content:
          "Search sourced company profiles: business model, funding, competitors, strengths and risks.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Directory,
  errorComponent: DirectoryError,
  notFoundComponent: () => <p className="p-8 text-center text-muted-foreground">Nothing here.</p>,
});

function DirectoryError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-foreground">The companies could not be loaded.</p>
      <Button
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </div>
  );
}

function Directory() {
  const { data: companies } = useSuspenseQuery(companiesQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const filters = { q: search.q ?? "", industry: search.industry ?? "", stage: search.stage ?? "" };

  const setFilters = (patch: Partial<typeof filters>) => {
    const next = { ...filters, ...patch };
    const out: DirectorySearch = {};
    if (next.q) out.q = next.q;
    if (next.industry) out.industry = next.industry;
    if (next.stage) out.stage = next.stage;
    void navigate({ to: ".", search: out, replace: true, resetScroll: false });
  };

  const industries = [...new Set(companies.map((c) => c.industry).filter(Boolean))].sort();
  const stages = [...new Set(companies.flatMap((c) => (c.stage ? [c.stage] : [])))].sort();
  const shown = filterCompanies(companies, filters);
  const filtering = Boolean(filters.q || filters.industry || filters.stage);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 sm:px-6">
        <section className="py-10 sm:py-14">
          <p className="text-sm font-medium text-primary">Company intelligence</p>
          <h1 className="mt-3 max-w-3xl font-display text-5xl leading-[1.05] text-foreground sm:text-6xl">
            Company directory
          </h1>
          <p className="mt-4 max-w-xl text-base text-muted-foreground">
            Researched profiles with sources. Anything we have not verified yet is marked as not
            available instead of being guessed.
          </p>
        </section>

        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem_12rem]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search companies by name"
              placeholder="Search companies by name"
              className="bg-card pl-9"
              value={filters.q}
              onChange={(e) => setFilters({ q: e.target.value })}
            />
          </div>
          <Select
            value={filters.industry || ALL}
            onValueChange={(v) => setFilters({ industry: v === ALL ? "" : v })}
          >
            <SelectTrigger aria-label="Filter by industry" className="w-full bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All industries</SelectItem>
              {industries.map((i) => (
                <SelectItem key={i} value={i}>
                  {i}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={filters.stage || ALL}
            onValueChange={(v) => setFilters({ stage: v === ALL ? "" : v })}
            disabled={stages.length === 0}
          >
            <SelectTrigger aria-label="Filter by company stage" className="w-full bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{stages.length ? "All stages" : "Stage: no data yet"}</SelectItem>
              {stages.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="mt-5 mb-4 flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {shown.length} {shown.length === 1 ? "company" : "companies"}
          </p>
          {filtering && (
            <Button variant="ghost" size="sm" onClick={() => setFilters({ q: "", industry: "", stage: "" })}>
              Clear filters
            </Button>
          )}
        </div>

        {shown.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
            {companies.length === 0 ? "No companies yet." : "No companies match your search."}
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((c) => (
              <li key={c.id}>
                <Link
                  to="/companies/$slug"
                  params={{ slug: c.slug }}
                  className="flex h-full flex-col rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) transition-all hover:-translate-y-0.5 hover:border-primary/40 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                    <CompanyLogo name={c.name} logoUrl={c.logoUrl} />
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-2xl leading-tight text-foreground">
                        {c.name}
                      </h2>
                      <p className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        {c.industry || "Industry not available"}
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 line-clamp-3 text-sm text-muted-foreground">
                    {c.whatItDoes || "Profile not researched yet."}
                  </p>
                  <div className="mt-auto flex flex-wrap gap-2 pt-4 text-xs text-muted-foreground">
                    {c.stage && (
                      <span className="rounded-full bg-accent px-2.5 py-0.5 font-medium text-accent-foreground">
                        {c.stage}
                      </span>
                    )}
                    {c.headquarters && <span className="py-0.5">{c.headquarters}</span>}
                    {c.foundedYear && <span className="py-0.5">Founded {c.foundedYear}</span>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
