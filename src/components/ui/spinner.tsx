import { cn } from "@/lib/utils";

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn(
        "inline-block h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent text-muted-foreground/60",
        className,
      )}
    />
  );
}

export function LoadingBlock({ className }: { className?: string }) {
  return (
    <div className={cn("flex w-full items-center justify-center py-10", className)}>
      <Spinner className="h-6 w-6" />
    </div>
  );
}
