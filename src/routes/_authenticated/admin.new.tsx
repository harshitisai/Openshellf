import { createFileRoute } from "@tanstack/react-router";
import { CaseForm } from "@/components/case-form";

export const Route = createFileRoute("/_authenticated/admin/new")({
  head: () => ({ meta: [{ title: "Add case — OpenShelf" }, { name: "robots", content: "noindex" }] }),
  component: () => <CaseForm existing={null} />,
});
