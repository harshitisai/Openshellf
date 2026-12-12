import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight, ExternalLink } from "lucide-react";
import { DifficultyBadge, SiteFooter, SiteHeader } from "@/components/brand";
import { CompanyLogo } from "@/components/company-logo";
import { Button } from "@/components/ui/button";
import { getCompany } from "@/lib/companies.functions";
import { formatDate, isWebLink } from "@/lib/companies";

const companyQuery = (slug: string) =>
  queryOptions({ queryKey: ["company", slug], queryFn: () => getCompany({ data: { slug } }) });

export const Route = createFileRoute("/companies/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(companyQuery(params.slug)),
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Company — OpenShelf" }, { name: "robots", content: "noindex" }] };
    }
    const { company } = loaderData;
    const title = `${company.name} — company profile — OpenShelf`;
    const description =
      company.whatItDoes.slice(0, 155) ||
      `${company.name}: business model, funding, competitors and research sources.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
      ],
    };
  },
  component: CompanyPage,
  errorComponent: CompanyError,
  notFoundComponent: CompanyNotFound,
});

function CompanyNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="font-display text-4xl text-foreground">Company not found</h1>
      <p className="text-muted-foreground">This profile may have been removed.</p>
      <Button asChild>
        <Link to="/companies">Back to the directory</Link>
      </Button>
    </div>
  );
}

function CompanyError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-foreground">This profile could not be loaded.</p>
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

/** Shown wherever a field has no verified information. */
function Missing() {
  return (
    <span className="inline-flex items-center rounded-md border border-dashed border-border px-2 py-0.5 text-xs text-muted-foreground">
      Not available yet
    </span>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border py-7">
      <h2 className="font-display text-3xl text-foreground">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1.5 text-[0.95rem] leading-relaxed text-foreground/90">{children}</dd>
    </div>
  );
}

function Text({ value }: { value: string | number | null }) {
  const text = value === null ? "" : String(value).trim();
  return text ? <p className="whitespace-pre-line">{text}</p> : <Missing />;
}

function Bullets({ items }: { items: string[] }) {
  if (items.length === 0) return <Missing />;
  return (
    <ul className="list-disc space-y-1 pl-5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function OutLink({ url, children }: { url: string; children: React.ReactNode }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex max-w-full items-center gap-1 text-primary underline-offset-4 hover:underline"
    >
      <span className="truncate">{children}</span>
      <ExternalLink className="size-3.5 shrink-0" />
    </a>
  );
}

function CompanyPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(companyQuery(slug));
  const { company: c, cases } = data;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader>
        <Button asChild variant="ghost" size="sm">
          <Link to="/companies">
            <ArrowLeft />
            Directory
          </Link>
        </Button>
      </SiteHeader>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        <header className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 pb-7">
          <CompanyLogo name={c.name} logoUrl={c.logoUrl} className="size-16 sm:size-20" />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {c.industry || "Industry not available"}
            </p>
            <h1 className="mt-1 font-display text-4xl leading-tight text-foreground sm:text-5xl">
              {c.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              {c.stage && (
                <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
                  {c.stage}
                </span>
              )}
              <span>
                {c.lastResearchedOn
                  ? `Last researched ${formatDate(c.lastResearchedOn)}`
                  : "Not researched yet"}
              </span>
            </div>
          </div>
        </header>

        <Section title="Company overview">
          <dl className="grid gap-5 sm:grid-cols-2">
            <Fact label="Founded">
              <Text value={c.foundedYear} />
            </Fact>
            <Fact label="Headquarters">
              <Text value={c.headquarters} />
            </Fact>
            <Fact label="Industry">
              <Text value={c.industry} />
            </Fact>
            <Fact label="Stage">
              <Text value={c.stage} />
            </Fact>
            <Fact label="Website">
              {isWebLink(c.website) ? (
                <OutLink url={c.website}>{c.website.replace(/^https?:\/\//i, "")}</OutLink>
              ) : (
                <Missing />
              )}
            </Fact>
            <Fact label="Founders">
              <Bullets items={c.founders} />
            </Fact>
          </dl>
        </Section>

        <Section title="Business model">
          <dl className="grid gap-5">
            <Fact label="What the company does">
              <Text value={c.whatItDoes} />
            </Fact>
            <Fact label="Who its customers are">
              <Text value={c.customers} />
            </Fact>
            <Fact label="How it generates revenue">
              <Text value={c.revenueModel} />
            </Fact>
            <Fact label="Main products and services">
              <Bullets items={c.products} />
            </Fact>
          </dl>
        </Section>

        <Section title="Financials and growth">
          <dl className="grid gap-5 sm:grid-cols-2">
            <Fact label="Funding history">
              {c.fundingHistory.length ? (
                <ul className="divide-y divide-border rounded-lg border border-border bg-card">
                  {c.fundingHistory.map((round) => (
                    <li
                      key={`${round.label}-${round.value}`}
                      className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-3 py-2 text-sm"
                    >
                      <span className="min-w-0">{round.label}</span>
                      <span className="font-medium text-foreground">{round.value}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <Missing />
              )}
            </Fact>
            <Fact label="Investors">
              <Bullets items={c.investors} />
            </Fact>
            <Fact label="Revenue">
              {c.revenueInfo.trim() && isWebLink(c.revenueSourceUrl) ? (
                <>
                  <p className="whitespace-pre-line">{c.revenueInfo}</p>
                  <p className="mt-1 text-sm">
                    <OutLink url={c.revenueSourceUrl}>Source for this figure</OutLink>
                  </p>
                </>
              ) : (
                <Missing />
              )}
            </Fact>
            <Fact label="Acquisitions">
              <Bullets items={c.acquisitions} />
            </Fact>
            <div className="sm:col-span-2">
              <Fact label="Important growth milestones">
                <Bullets items={c.milestones} />
              </Fact>
            </div>
          </dl>
        </Section>

        <Section title="Competitive landscape">
          <dl className="grid gap-5 sm:grid-cols-2">
            <Fact label="Main competitors">
              {c.competitors.length ? (
                <ul className="list-disc space-y-1 pl-5">
                  {c.competitors.map((rival) => (
                    <li key={rival.name}>
                      <span className="font-medium text-foreground">{rival.name}</span>
                      {rival.note && ` — ${rival.note}`}
                    </li>
                  ))}
                </ul>
              ) : (
                <Missing />
              )}
            </Fact>
            <Fact label="Competitive advantages">
              <Bullets items={c.advantages} />
            </Fact>
            <div className="sm:col-span-2">
              <Fact label="Market positioning">
                <Text value={c.positioning} />
              </Fact>
            </div>
          </dl>
        </Section>

        <Section title="Business analysis">
          <dl className="grid gap-4 sm:grid-cols-2">
            {(
              [
                ["Strengths", c.strengths],
                ["Weaknesses", c.weaknesses],
                ["Risks", c.risks],
                ["Growth opportunities", c.opportunities],
              ] as const
            ).map(([label, items]) => (
              <div key={label} className="rounded-xl border border-border bg-card p-4">
                <Fact label={label}>
                  <Bullets items={[...items]} />
                </Fact>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="Research references">
          {c.sources.length ? (
            <ol className="space-y-3">
              {c.sources.map((source, index) => (
                <li
                  key={`${source.title}-${source.url}`}
                  className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 text-[0.95rem]"
                >
                  <span className="text-muted-foreground">{index + 1}.</span>
                  <div className="min-w-0">
                    {isWebLink(source.url) ? (
                      <OutLink url={source.url}>{source.title || source.url}</OutLink>
                    ) : (
                      <p className="text-foreground/90">{source.title}</p>
                    )}
                    <p className="text-sm text-muted-foreground">
                      {source.published
                        ? `Published ${formatDate(source.published)}`
                        : "Publication date not available"}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">
              No sources added yet, so nothing on this profile should be treated as verified.
            </p>
          )}
          <p className="mt-4 text-sm text-muted-foreground">
            {c.lastResearchedOn
              ? `Last researched on ${formatDate(c.lastResearchedOn)}.`
              : "This profile has not been researched yet."}
          </p>
        </Section>

        {cases.length > 0 && (
          <Section title={`Case studies on ${c.name}`}>
            <ul className="divide-y divide-border rounded-xl border border-border bg-card">
              {cases.map((item) => (
                <li key={item.id}>
                  <Link
                    to="/cases/$slug"
                    params={{ slug: item.slug }}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 transition-colors hover:bg-accent/50"
                  >
                    <span className="min-w-0 truncate font-medium text-foreground">{item.title}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      <DifficultyBadge difficulty={item.difficulty} />
                      <ArrowUpRight className="size-4 text-primary" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
