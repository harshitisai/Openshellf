import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SiteHeader } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

// Owner area. Signed-in only; the database also refuses case changes from anyone but the owner.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: OwnerLayout,
});

function OwnerLayout() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: isOwner, isPending } = useQuery({
    queryKey: ["is-owner", user.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      if (error) throw new Error(error.message);
      return data;
    },
  });

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader>
        <span className="hidden max-w-48 truncate text-sm text-muted-foreground sm:inline">
          {user.email}
        </span>
        <Button variant="outline" size="sm" onClick={() => void signOut()}>
          Sign out
        </Button>
      </SiteHeader>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        {isPending ? (
          <p className="text-muted-foreground">Checking access…</p>
        ) : isOwner ? (
          <>
            <nav aria-label="Owner sections" className="mb-6 flex gap-1 border-b border-border">
              {(
                [
                  ["/admin", "Cases"],
                  ["/admin/companies", "Companies"],
                ] as const
              ).map(([to, label]) => (
                <Link
                  key={to}
                  to={to}
                  activeOptions={{ exact: to === "/admin" }}
                  className="-mb-px border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
                  activeProps={{ className: "border-primary! text-foreground!" }}
                >
                  {label}
                </Link>
              ))}
            </nav>
            <Outlet />
          </>
        ) : (
          <div className="mx-auto max-w-md rounded-xl border border-border bg-card p-6 text-center">
            <h1 className="font-display text-3xl text-foreground">Not the owner account</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {user.email} cannot add or edit cases. Sign out and use the owner's account.
            </p>
            <Button asChild variant="link" className="mt-2">
              <Link to="/">Back to cases</Link>
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
