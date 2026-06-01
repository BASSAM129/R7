"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { Card, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

type Step = "idle" | "enrolling" | "verifying" | "done";

type AAL = { current: string | null; next: string | null };
type Factor = {
  id: string;
  status: string;
  factor_type: string;
  friendly_name: string | null;
};

export default function AccountMfaPanel({
  initialAal,
  initialFactors,
}: {
  initialAal: AAL | null;
  initialFactors: Factor[];
}) {
  const supabase = useMemo(() => createClient(), []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [aal, setAal] = useState<AAL | null>(initialAal);
  const [factors, setFactors] = useState<Factor[]>(initialFactors);

  const [step, setStep] = useState<Step>("idle");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrSvg, setQrSvg] = useState<string | null>(null);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");

  async function refreshState() {
    setLoading(true);
    setError(null);

    const [{ data: aalData, error: aalErr }, { data: lfData, error: lfErr }] =
      await Promise.all([
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        supabase.auth.mfa.listFactors(),
      ]);

    if (aalErr) setError(aalErr.message);
    if (lfErr) setError(lfErr.message);

    setAal({
      current: (aalData as unknown as { currentLevel?: string | null })?.currentLevel ?? null,
      next: (aalData as unknown as { nextLevel?: string | null })?.nextLevel ?? null,
    });
    const all =
      (lfData as unknown as { all?: Factor[] | null })?.all ?? [];
    setFactors(all);
    setLoading(false);
  }

  async function startTotp() {
    setError(null);
    setStep("enrolling");

    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "R7 STORE",
    });

    if (error) {
      setError(error.message);
      setStep("idle");
      return;
    }

    const enrolled = data as unknown as {
      id: string;
      totp?: { qr_code?: string | null; secret?: string | null };
    };
    setFactorId(enrolled.id);
    setQrSvg(enrolled.totp?.qr_code ?? null);
    setTotpSecret(enrolled.totp?.secret ?? null);
    setStep("verifying");
  }

  async function verifyTotp() {
    if (!factorId) return;

    setError(null);
    setStep("verifying");

    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId,
      code,
    });

    if (error) {
      setError(error.message);
      return;
    }

    setStep("done");
    setCode("");
    await refreshState();
  }

  async function removeFactor(id: string) {
    setError(null);
    const { error } = await supabase.auth.mfa.unenroll({ factorId: id });
    if (error) {
      setError(error.message);
      return;
    }
    await refreshState();
  }

  const hasVerified = factors.some((f) => f.status === "verified");

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">المصادقة الثنائية (2FA)</div>
              <div className="mt-1 text-xs text-[color:var(--muted)]">
                فعّل TOTP عبر Google Authenticator / Authy
              </div>
            </div>
            {loading ? (
              <Badge>جاري</Badge>
            ) : hasVerified ? (
              <Badge variant="success">مفعلة</Badge>
            ) : (
              <Badge>غير مفعلة</Badge>
            )}
          </div>

          {aal ? (
            <div className="mt-4 grid grid-cols-1 gap-2 text-xs text-[color:var(--muted)] sm:grid-cols-2">
              <div>المستوى الحالي: {aal.current ?? "—"}</div>
              <div>المستوى التالي: {aal.next ?? "—"}</div>
            </div>
          ) : null}

          {error ? (
            <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={startTotp}
              disabled={loading || step === "enrolling" || step === "verifying"}
            >
              تفعيل 2FA
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={refreshState}
              disabled={loading}
            >
              تحديث
            </Button>
          </div>
        </CardContent>
      </Card>

      {step === "verifying" ? (
        <Card>
          <CardContent className="p-6">
            <div className="text-sm font-semibold">التحقق</div>
            <div className="mt-1 text-xs text-[color:var(--muted)]">
              امسح QR ثم اكتب الكود
            </div>

            {qrSvg ? (
              <div className="mt-4 overflow-hidden rounded-2xl border bg-white p-4">
                <div className="relative mx-auto h-52 w-52">
                  <Image alt="QR" src={qrSvg} fill unoptimized />
                </div>
              </div>
            ) : null}

            {totpSecret ? (
              <div className="mt-4 rounded-2xl border bg-[color:var(--background)] p-4 text-xs text-[color:var(--foreground)]">
                السر: {totpSecret}
              </div>
            ) : null}

            <div className="mt-4 space-y-2">
              <label className="text-sm font-medium">الكود</label>
              <Input
                inputMode="numeric"
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              <Button type="button" className="w-full" onClick={verifyTotp} disabled={!code}>
                تأكيد
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {!loading && factors.length > 0 ? (
        <Card>
          <CardContent className="p-6">
            <div className="text-sm font-semibold">العوامل</div>
            <div className="mt-4 space-y-2">
              {factors.map((f) => (
                <div
                  key={f.id}
                  className="flex flex-col gap-2 rounded-2xl border bg-[color:var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="text-sm">
                    <div className="font-semibold">
                      {f.friendly_name ?? f.factor_type ?? "factor"}
                    </div>
                    <div className="mt-1 text-xs text-[color:var(--muted)]">
                      {f.factor_type} • {f.status}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => removeFactor(f.id)}
                  >
                    إزالة
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
