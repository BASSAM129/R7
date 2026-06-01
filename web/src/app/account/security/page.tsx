import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AccountMfaPanel from "@/components/AccountMfaPanel";

export const dynamic = "force-dynamic";

type Factor = {
  id: string;
  status: string;
  factor_type: string;
  friendly_name: string | null;
};

export default async function AccountSecurityPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/account/security");

  const [{ data: aalData }, { data: factorsData }] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
  ]);

  const initialAal = {
    current: (aalData as unknown as { currentLevel?: string | null })?.currentLevel ?? null,
    next: (aalData as unknown as { nextLevel?: string | null })?.nextLevel ?? null,
  };

  const initialFactors =
    (factorsData as unknown as { all?: Factor[] | null })?.all ?? [];

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <Link href="/account" className="text-sm text-[color:var(--muted)] hover:text-[color:var(--foreground)]">
        رجوع للحساب
      </Link>
      <div className="mt-4">
        <AccountMfaPanel initialAal={initialAal} initialFactors={initialFactors} />
      </div>
    </div>
  );
}
