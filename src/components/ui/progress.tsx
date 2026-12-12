import { cn } from "cn";

interface ProgressProps {
  value: number;
  className?: string;
}

export function Progress({ value, className }: ProgressProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));

  return (
    <div
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-violet-100 ring-1 ring-violet-200/80",
        className
      )}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-500 transition-all duration-300"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
