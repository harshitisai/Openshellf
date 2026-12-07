import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { DifficultyBadge } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: [{ title: "Manage cases — OpenShelf" }, { name: "robots", content: "noindex" }] }),
  component: AdminCases,
});

function AdminCases() {
  const { data: cases, isPending, error } = useQuery({
    queryKey: ["admin-cases"],
    queryFn: async () => {
      const { data, error: queryError } = await supabase
        .from("cases")
        .select("id, title, company, industry, difficulty, is_published")
        .order("created_at", { ascending: false });
      if (queryError) throw new Error(queryError.message);
      return data;
    },
  });

  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="truncate font-display text-4xl text-foreground">Your cases</h1>
        <Button asChild>
          <Link to="/admin/new">
            <Plus />
            Add case
          </Link>
        </Button>
      </div>

      {isPending && <p className="mt-6 text-muted-foreground">Loading…</p>}
      {error && <p className="mt-6 text-destructive">Cases could not be loaded.</p>}
      {cases && cases.length === 0 && (
        <p className="mt-6 rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
          No cases yet. Add your first one.
        </p>
      )}
      {cases && cases.length > 0 && (
        <ul className="mt-6 divide-y divide-border rounded-xl border border-border bg-card">
          {cases.map((item) => (
            <li key={item.id}>
              <Link
                to="/admin/$id"
                params={{ id: item.id }}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 transition-colors hover:bg-accent/50"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{item.title}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {item.company} · {item.industry}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {!item.is_published && (
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                      Hidden
                    </span>
                  )}
                  <DifficultyBadge difficulty={item.difficulty} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
