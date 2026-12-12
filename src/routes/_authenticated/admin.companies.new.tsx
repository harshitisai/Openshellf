import { createFileRoute } from "@tanstack/react-router";
import { CompanyForm } from "@/components/company-form";

export const Route = createFileRoute("/_authenticated/admin/companies/new")({
  head: () => ({
    meta: [{ title: "Add company — OpenShelf" }, { name: "robots", content: "noindex" }],
  }),
  component: () => <CompanyForm existing={null} />,
});
