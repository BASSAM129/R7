export function getSafeNextPath(value: string | null | undefined) {
  const next = String(value ?? "/").trim();
  if (!next.startsWith("/")) return "/";
  if (next.startsWith("//")) return "/";
  if (next.includes("\\")) return "/";
  if (next.includes("\u0000")) return "/";
  return next || "/";
}

