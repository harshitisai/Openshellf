import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/companies/")({
  head: () => ({
    meta: [{ title: "Manage companies — OpenShelf" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminCompanies,
});

function AdminCompanies() {
  const { data: companies, isPending, error } = useQuery({
    queryKey: ["admin-companies"],
    queryFn: async () => {
      const { data, error: queryError } = await supabase
        .from("companies")
        .select("id, name, industry, stage, is_published, last_researched_on")
        .order("name", { ascending: true });
      if (queryError) throw new Error(queryError.message);
      return data;
    },
  });

  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="truncate font-display text-4xl text-foreground">Your companies</h1>
        <Button asChild>
          <Link to="/admin/companies/new">
            <Plus />
            Add company
          </Link>
        </Button>
      </div>

      {isPending && <p className="mt-6 text-muted-foreground">Loading…</p>}
      {error && <p className="mt-6 text-destructive">Companies could not be loaded.</p>}
      {companies && companies.length === 0 && (
        <p className="mt-6 rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
          No companies yet. Add your first one.
        </p>
      )}
      {companies && companies.length > 0 && (
        <ul className="mt-6 divide-y divide-border rounded-xl border border-border bg-card">
          {companies.map((item) => (
            <li key={item.id}>
              <Link
                to="/admin/companies/$id"
                params={{ id: item.id }}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 transition-colors hover:bg-accent/50"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{item.name}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {[item.industry, item.stage].filter(Boolean).join(" · ") || "No category yet"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {!item.is_published && (
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                      Hidden
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground">
                    {item.last_researched_on ? "Researched" : "Not researched"}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
