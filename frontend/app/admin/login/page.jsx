"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminRequest, setAdminToken } from "@/lib/admin/api";
import FormField, { TextInput } from "@/components/admin/ui/FormField";
import { PrimaryButton } from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Set once a password-only login comes back with a two-factor challenge instead of a session.
  const [pendingToken, setPendingToken] = useState(null);
  const [code, setCode] = useState("");

  async function submitPassword(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await adminRequest("/auth/login", { method: "POST", body: { email, password } });
      if (result.session) {
        setAdminToken(result.session.accessToken);
        router.replace("/admin");
        return;
      }
      setPendingToken(result.twoFactor.pendingToken);
      setBusy(false);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function submitCode(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const session = await adminRequest("/auth/2fa/verify", { method: "POST", body: { pendingToken, code } });
      setAdminToken(session.accessToken);
      router.replace("/admin");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="tw:flex tw:min-h-screen tw:items-center tw:justify-center tw:bg-ivory tw:px-4">
      <div className="tw:w-full tw:max-w-sm tw:rounded-lg tw:border tw:border-admin-border tw:bg-admin-white tw:p-6 tw:shadow-sm">
        <div className="tw:mb-6 tw:text-center">
          <span className="tw:text-2xl tw:font-semibold tw:tracking-wide tw:text-gold">E.</span>
          <div className="tw:text-sm tw:text-text-secondary">Admin sign in</div>
        </div>

        {pendingToken ? (
          <>
            <h1 className="tw:mb-1 tw:text-base tw:font-semibold tw:text-text-primary">Two-factor verification</h1>
            <p className="tw:mb-4 tw:text-sm tw:text-text-secondary">Enter the 6-digit code from your authenticator app.</p>
            <form onSubmit={submitCode} className="tw:flex tw:flex-col tw:gap-3">
              <FormField label="Authentication code" htmlFor="admin-2fa-code">
                <TextInput
                  id="admin-2fa-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  autoFocus
                  required
                />
              </FormField>
              {error && <Alert tone="danger">{error}</Alert>}
              <PrimaryButton type="submit" disabled={busy || code.length !== 6} className="tw:w-full">
                {busy ? "Verifying..." : "Verify"}
              </PrimaryButton>
              <button
                type="button"
                className="tw:cursor-pointer tw:text-sm tw:text-text-secondary tw:hover:text-chocolate tw:hover:underline"
                onClick={() => {
                  setPendingToken(null);
                  setCode("");
                  setError("");
                }}
              >
                Back to sign in
              </button>
            </form>
          </>
        ) : (
          <form onSubmit={submitPassword} className="tw:flex tw:flex-col tw:gap-3">
            <FormField label="Email" htmlFor="admin-email">
              <TextInput id="admin-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </FormField>
            <FormField label="Password" htmlFor="admin-password">
              <TextInput id="admin-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </FormField>
            {error && <Alert tone="danger">{error}</Alert>}
            <PrimaryButton type="submit" disabled={busy} className="tw:w-full">
              {busy ? "Signing in..." : "Sign in"}
            </PrimaryButton>
          </form>
        )}
      </div>
    </div>
  );
}
