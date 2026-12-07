import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowUpRight } from "lucide-react";
import { DifficultyBadge, SiteFooter, SiteHeader } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { listCases } from "@/lib/cases.functions";

const casesQuery = queryOptions({ queryKey: ["cases"], queryFn: () => listCases() });

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(casesQuery),
  head: () => ({
    meta: [
      { title: "OpenShelf — Practice business case studies" },
      {
        name: "description",
        content:
          "Pick a business case study, practise it with an AI case interviewer and get a score out of 100 with clear feedback.",
      },
      { property: "og:title", content: "OpenShelf — Practice business case studies" },
      {
        property: "og:description",
        content:
          "Pick a business case study, practise it with an AI case interviewer and get a score out of 100 with clear feedback.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: IndexError,
  notFoundComponent: () => <p className="p-8 text-center text-muted-foreground">Nothing here.</p>,
});

function IndexError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-foreground">The cases could not be loaded.</p>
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

function Index() {
  const { data: cases } = useSuspenseQuery(casesQuery);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 sm:px-6">
        <section className="py-10 sm:py-16">
          <p className="text-sm font-medium text-primary">Case interview practice</p>
          <h1 className="mt-3 max-w-3xl font-display text-5xl leading-[1.05] text-foreground sm:text-7xl">
            Pick a case off the shelf. Get interviewed on it.
          </h1>
          <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
            Read a real business case, answer an AI interviewer one question at a time, and finish
            with a score out of 100 and clear feedback.
          </p>
        </section>

        <div className="mb-5 flex items-baseline justify-between gap-3">
          <h2 className="font-display text-3xl text-foreground">Case studies</h2>
          <p className="text-sm text-muted-foreground">
            {cases.length} {cases.length === 1 ? "case" : "cases"}
          </p>
        </div>

        {cases.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
            No cases yet. New cases will appear here soon.
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cases.map((item) => (
              <li key={item.id}>
                <Link
                  to="/cases/$slug"
                  params={{ slug: item.slug }}
                  className="group flex h-full flex-col rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) transition-all hover:-translate-y-0.5 hover:border-primary/40 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {item.industry}
                    </p>
                    <DifficultyBadge difficulty={item.difficulty} />
                  </div>
                  <h3 className="mt-4 font-display text-[1.7rem] leading-tight text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-foreground">{item.company}</p>
                  {item.summary && (
                    <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{item.summary}</p>
                  )}
                  <span className="mt-auto flex items-center gap-1 pt-5 text-sm font-medium text-primary">
                    Open case
                    <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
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
