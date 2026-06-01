import { cx } from "@/lib/cx";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
type ButtonSize = "sm" | "md";

export default function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-[var(--radius)] border px-4 font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--background)] disabled:pointer-events-none disabled:opacity-60";

  const sizeClass = size === "sm" ? "h-9 text-sm" : "h-11 text-sm";

  const variantClass =
    variant === "primary"
      ? "border-transparent bg-[linear-gradient(135deg,var(--accent),var(--accent-2),var(--accent-3))] text-black shadow-[var(--shadow-soft)] hover:brightness-105"
      : variant === "secondary"
        ? "border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--foreground)] hover:bg-[color:var(--surface-2)]"
        : variant === "danger"
          ? "bg-red-600 text-white border-red-600 hover:bg-red-500"
          : "border-transparent bg-transparent text-[color:var(--foreground)] hover:bg-[color:var(--surface-2)]";

  return (
    <button
      className={cx(base, sizeClass, variantClass, className)}
      {...props}
    />
  );
}
