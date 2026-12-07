import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { DifficultyBadge, SiteFooter, SiteHeader } from "@/components/brand";
import { DoubtChat } from "@/components/doubt-chat";
import { PracticeChat } from "@/components/practice-chat";
import { Button } from "@/components/ui/button";
import { getCase } from "@/lib/cases.functions";
import { cn } from "@/lib/utils";

const caseQuery = (slug: string) =>
  queryOptions({ queryKey: ["case", slug], queryFn: () => getCase({ data: { slug } }) });

type Tab = "practice" | "doubt";

export const Route = createFileRoute("/cases/$slug")({
  validateSearch: (search: Record<string, unknown>): { tab?: "doubt" } =>
    search["tab"] === "doubt" ? { tab: "doubt" } : {},
  loader: ({ context, params }) => context.queryClient.ensureQueryData(caseQuery(params.slug)),
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Case — OpenShelf" }, { name: "robots", content: "noindex" }] };
    }
    const title = `${loaderData.title} — OpenShelf`;
    const description =
      loaderData.summary || `Practise the ${loaderData.company} case with an AI interviewer.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: CasePage,
  errorComponent: CaseError,
  notFoundComponent: CaseNotFound,
});

function CaseNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="font-display text-4xl text-foreground">Case not found</h1>
      <p className="text-muted-foreground">This case may have been removed.</p>
      <Button asChild>
        <Link to="/">Back to all cases</Link>
      </Button>
    </div>
  );
}

function CaseError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-foreground">This case could not be loaded.</p>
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

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border py-7">
      <h2 className="font-display text-2xl text-foreground">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Paragraphs({ text }: { text: string }) {
  return (
    <div className="space-y-3 text-[0.95rem] leading-relaxed text-foreground/90">
      {text
        .split(/\n\s*\n/)
        .filter((p) => p.trim())
        .map((paragraph) => (
          <p key={paragraph.slice(0, 40)} className="whitespace-pre-line">
            {paragraph}
          </p>
        ))}
    </div>
  );
}

function CasePage() {
  const { slug } = Route.useParams();
  const { tab: searchTab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: c } = useSuspenseQuery(caseQuery(slug));
  const tab: Tab = searchTab ?? "practice";

  const setTab = (next: Tab) =>
    void navigate({
      to: ".",
      search: next === "doubt" ? { tab: "doubt" } : {},
      replace: true,
      resetScroll: false,
    });

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader>
        <Button asChild variant="ghost" size="sm">
          <Link to="/">
            <ArrowLeft />
            All cases
          </Link>
        </Button>
      </SiteHeader>

      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-10">
        <article className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {c.industry}
            </p>
            <DifficultyBadge difficulty={c.difficulty} />
          </div>
          <h1 className="mt-3 font-display text-4xl leading-tight text-foreground sm:text-5xl">
            {c.title}
          </h1>
          <p className="mt-2 text-base font-medium text-foreground">{c.company}</p>
          {c.summary && <p className="mt-3 max-w-2xl text-muted-foreground">{c.summary}</p>}
          <Button asChild className="mt-5 lg:hidden">
            <a href="#practice">Start practising</a>
          </Button>

          <div className="mt-7">
            {c.background && (
              <Section title="Background">
                <Paragraphs text={c.background} />
              </Section>
            )}
            {c.problem && (
              <Section title="The problem">
                <div className="rounded-xl border border-primary/20 bg-accent/60 p-4">
                  <Paragraphs text={c.problem} />
                </div>
              </Section>
            )}
            {c.keyNumbers.length > 0 && (
              <Section title="Key numbers">
                <dl className="grid gap-3 sm:grid-cols-2">
                  {c.keyNumbers.map((n) => (
                    <div key={n.label} className="rounded-lg border border-border bg-card p-3.5">
                      <dt className="text-xs text-muted-foreground">{n.label}</dt>
                      <dd className="mt-1 text-base font-semibold text-foreground">{n.value}</dd>
                    </div>
                  ))}
                </dl>
              </Section>
            )}
            {c.competitors.length > 0 && (
              <Section title="Competitors">
                <ul className="flex flex-wrap gap-2">
                  {c.competitors.map((n) => (
                    <li
                      key={n.name}
                      className="rounded-lg border border-border bg-card px-3 py-2 text-sm"
                    >
                      <span className="font-medium text-foreground">{n.name}</span>
                      {n.note && <span className="text-muted-foreground"> · {n.note}</span>}
                    </li>
                  ))}
                </ul>
              </Section>
            )}
            {c.keyLearnings.length > 0 && (
              <Section title="Key learnings">
                <details className="group rounded-lg border border-border bg-card">
                  <summary className="cursor-pointer list-none px-4 py-3 text-sm font-medium text-primary">
                    <span className="group-open:hidden">Show key learnings (try practising first)</span>
                    <span className="hidden group-open:inline">Hide key learnings</span>
                  </summary>
                  <ul className="space-y-2.5 border-t border-border px-4 py-4 text-[0.95rem] text-foreground/90">
                    {c.keyLearnings.map((learning) => (
                      <li key={learning} className="flex gap-2.5">
                        <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                        <span className="min-w-0">{learning}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              </Section>
            )}
            {c.sourceLinks.length > 0 && (
              <Section title="Sources">
                <ul className="space-y-1.5 text-sm">
                  {c.sourceLinks.map((s) => (
                    <li key={s.label + s.url}>
                      {s.url ? (
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-primary underline-offset-4 hover:underline"
                        >
                          {s.label || s.url}
                          <ExternalLink className="size-3.5 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground">{s.label}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </Section>
            )}
          </div>
        </article>

        <aside id="practice" className="min-w-0 scroll-mt-20 lg:sticky lg:top-20 lg:self-start">
          <div className="flex h-[78vh] min-h-[30rem] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-(--shadow-card) lg:h-[calc(100vh-7rem)]">
            <div role="tablist" aria-label="Practice tools" className="grid grid-cols-2 gap-1 border-b border-border bg-muted p-1">
              {(
                [
                  ["practice", "Practice"],
                  ["doubt", "Ask a doubt"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={tab === value}
                  onClick={() => setTab(value)}
                  className={cn(
                    "rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                    tab === value
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            {/* Both chats stay mounted so switching tabs never loses a conversation. */}
            <div role="tabpanel" className={cn("min-h-0 flex-1", tab !== "practice" && "hidden")}>
              <PracticeChat caseId={c.id} caseTitle={c.title} />
            </div>
            <div role="tabpanel" className={cn("min-h-0 flex-1", tab !== "doubt" && "hidden")}>
              <DoubtChat caseId={c.id} />
            </div>
          </div>
        </aside>
      </main>
      <SiteFooter />
    </div>
  );
}
