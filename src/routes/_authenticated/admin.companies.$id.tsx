import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CompanyForm } from "@/components/company-form";
import { supabase } from "@/integrations/supabase/client";
import { toCompany } from "@/lib/companies";

export const Route = createFileRoute("/_authenticated/admin/companies/$id")({
  head: () => ({
    meta: [{ title: "Edit company — OpenShelf" }, { name: "robots", content: "noindex" }],
  }),
  component: EditCompany,
});

function EditCompany() {
  const { id } = Route.useParams();
  const { data, isPending, error } = useQuery({
    queryKey: ["admin-company", id],
    queryFn: async () => {
      const { data: row, error: queryError } = await supabase
        .from("companies")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (queryError) throw new Error(queryError.message);
      return row ? toCompany(row) : null;
    },
  });

  if (isPending) return <p className="text-muted-foreground">Loading…</p>;
  if (error || !data) {
    return (
      <p className="text-muted-foreground">
        This company could not be found.{" "}
        <Link to="/admin/companies" className="text-primary underline-offset-4 hover:underline">
          Back to your companies
        </Link>
      </p>
    );
  }
  return <CompanyForm key={data.id} existing={data} />;
}
