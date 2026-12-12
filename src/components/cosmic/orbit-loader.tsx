import { cn } from "@/lib/utils";

/** Small neutral spinner used for loading states. */
export function OrbitLoader({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block size-[1em] min-h-[1rem] min-w-[1rem] animate-spin rounded-full border-2 border-current/20 border-t-current align-middle",
        className,
      )}
      aria-hidden
    />
  );
}
