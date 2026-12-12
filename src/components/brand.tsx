import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

/** OpenShelf mark: three books on a shelf. Also used as the chat identity. */
export function ShelfMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-8 shrink-0", className)}>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <rect x="8" y="8" width="4" height="14" rx="1" className="fill-primary-foreground" />
      <rect x="14" y="11" width="4" height="11" rx="1" className="fill-highlight" />
      <rect
        x="19.5"
        y="8.6"
        width="4"
        height="14"
        rx="1"
        transform="rotate(12 21.5 15.6)"
        className="fill-primary-foreground"
      />
      <rect x="6" y="23" width="20" height="2" rx="1" className="fill-primary-foreground" />
    </svg>
  );
}

export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto grid h-14 max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-6">
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <ShelfMark className="size-7" />
          <span className="truncate font-display text-2xl leading-none text-foreground">OpenShelf</span>
        </Link>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Link
            to="/companies"
            className="rounded-md px-2 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            activeProps={{ className: "text-foreground" }}
          >
            Companies
          </Link>
          {children}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-muted-foreground sm:px-6">
        <p>OpenShelf — case practice and company research.</p>
        <Link to="/companies" className="underline-offset-4 hover:text-foreground hover:underline">
          Company directory
        </Link>
        <Link to="/admin" className="underline-offset-4 hover:text-foreground hover:underline">
          Owner sign in
        </Link>
      </div>
    </footer>
  );
}

const difficultyStyles: Record<string, string> = {
  Easy: "bg-success text-success-foreground",
  Medium: "bg-warning text-warning-foreground",
  Hard: "bg-destructive/10 text-destructive",
};

export function DifficultyBadge({ difficulty }: { difficulty: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        difficultyStyles[difficulty] ?? "bg-muted text-muted-foreground",
      )}
    >
      {difficulty}
    </span>
  );
}
