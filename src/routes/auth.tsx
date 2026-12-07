import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { ShelfMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Owner sign in — OpenShelf" },
      { name: "description", content: "Sign in to manage OpenShelf case studies." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]!">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // After a sign-in that returns to this page, continue to the owner area.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/admin", replace: true });
    });
  }, [navigate]);

  async function signIn(provider: "google" | "lovable") {
    setError(null);
    setPending(true);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.error) {
      setPending(false);
      setError("Sign in did not work. Please try again.");
      return;
    }
    if (result.redirected) return;
    void navigate({ to: "/admin", replace: true });
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-7 text-center shadow-(--shadow-card)">
        <ShelfMark className="mx-auto size-11" />
        <h1 className="mt-4 font-display text-3xl text-foreground">Owner sign in</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Only the OpenShelf owner can add or edit cases.
        </p>
        <div className="mt-6 grid gap-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => void signIn("google")}
            className="h-10 gap-2.5 border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium text-[#1F1F1F] hover:bg-[#F2F2F2] hover:text-[#1F1F1F]"
          >
            <GoogleLogo />
            Sign in with Google
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => void signIn("lovable")}
            className="h-10 gap-2.5"
          >
            <LovableMark className="size-[18px]!" />
            Sign in with Lovable
          </Button>
        </div>
        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
        <Link to="/" className="mt-6 inline-block text-sm text-muted-foreground underline-offset-4 hover:underline">
          Back to cases
        </Link>
      </div>
    </div>
  );
}
