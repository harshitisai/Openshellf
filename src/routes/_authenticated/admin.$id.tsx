import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CaseForm } from "@/components/case-form";
import { supabase } from "@/integrations/supabase/client";
import { toCaseStudy } from "@/lib/cases";

export const Route = createFileRoute("/_authenticated/admin/$id")({
  head: () => ({ meta: [{ title: "Edit case — OpenShelf" }, { name: "robots", content: "noindex" }] }),
  component: EditCase,
});

function EditCase() {
  const { id } = Route.useParams();
  const { data, isPending, error } = useQuery({
    queryKey: ["admin-case", id],
    queryFn: async () => {
      const { data: row, error: queryError } = await supabase
        .from("cases")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (queryError) throw new Error(queryError.message);
      return row ? toCaseStudy(row) : null;
    },
  });

  if (isPending) return <p className="text-muted-foreground">Loading…</p>;
  if (error || !data) {
    return (
      <p className="text-muted-foreground">
        This case could not be found.{" "}
        <Link to="/admin" className="text-primary underline-offset-4 hover:underline">
          Back to your cases
        </Link>
      </p>
    );
  }
  return <CaseForm key={data.id} existing={data} />;
}
