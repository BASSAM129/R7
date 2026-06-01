type PostgrestishError = { message?: string | null; code?: string | null } | null | undefined;

export function isMissingColumnError(error: PostgrestishError) {
  const msg = String(error?.message ?? "").toLowerCase();
  const code = String(error?.code ?? "");
  return (
    code === "PGRST204" ||
    code === "42703" ||
    (msg.includes("could not find") && msg.includes("column")) ||
    (msg.includes("column") && msg.includes("does not exist")) ||
    msg.includes("schema cache")
  );
}
