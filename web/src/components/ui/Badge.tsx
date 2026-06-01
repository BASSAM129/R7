import { cx } from "@/lib/cx";

type BadgeVariant = "default" | "success" | "warning";

export default function Badge({
  variant = "default",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  const variantClass =
    variant === "success"
      ? "bg-emerald-500/10 text-emerald-100 border-emerald-500/30"
      : variant === "warning"
        ? "bg-amber-500/10 text-amber-100 border-amber-500/30"
        : "bg-[color:var(--surface-3)] text-[color:var(--foreground)] border-[color:var(--border)]";

  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold shadow-sm",
        variantClass,
        className,
      )}
      {...props}
    />
  );
}
