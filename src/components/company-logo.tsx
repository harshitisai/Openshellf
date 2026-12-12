import { useState } from "react";
import { isWebLink } from "@/lib/companies";
import { cn } from "@/lib/utils";

/** Company logo, or the first letter of the name when no logo is available. */
export function CompanyLogo({
  name,
  logoUrl,
  className,
}: {
  name: string;
  logoUrl: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const box = cn(
    "flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-secondary",
    className,
  );
  if (isWebLink(logoUrl) && !failed) {
    return (
      <div className={box}>
        <img
          src={logoUrl}
          alt={`${name} logo`}
          loading="lazy"
          className="size-full bg-white object-contain p-1"
          onError={() => setFailed(true)}
        />
      </div>
    );
  }
  return (
    <div className={box} aria-hidden="true">
      <span className="font-display text-2xl leading-none text-primary">
        {name.trim().charAt(0).toUpperCase() || "?"}
      </span>
    </div>
  );
}
