import logo from "@/assets/subha-om-logo.jpg.asset.json";
import { cn } from "@/lib/utils";

/**
 * The Subha Om Enterprises emblem. The source artwork is a navy disc on a white
 * square, so we crop it to a circle and sit it on a gold ring.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center rounded-full rule-gold p-[1.5px] shadow-sm",
        className,
      )}
    >
      <img
        src={logo.url}
        alt="Subha Om Enterprises logo"
        className="size-full rounded-full object-cover"
      />
    </span>
  );
}

export function BrandLockup({
  className,
  subtitle,
  invert = false,
}: {
  className?: string;
  subtitle?: string;
  invert?: boolean;
}) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <BrandMark className="size-10" />
      <span className="min-w-0">
        <span
          className={cn(
            "block font-display text-base font-bold leading-none tracking-tight",
            invert ? "text-gold" : "text-primary dark:text-accent",
          )}
        >
          Subha Om Enterprises
        </span>
        {subtitle && (
          <span
            className={cn(
              "mt-1 block text-[10px] uppercase tracking-[0.18em]",
              invert ? "text-accent/70" : "text-muted-foreground",
            )}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
