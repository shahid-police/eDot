"use client";

import { useEffect, useState } from "react";
import { adminRequest } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import Card from "@/components/admin/ui/Card";
import FormField, { TextInput } from "@/components/admin/ui/FormField";
import { PrimaryButton, SecondaryButton, DangerButton } from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";
import { LoadingState } from "@/components/admin/ui/States";

export default function AdminSecurityPage() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");

  // Enrollment flow state.
  const [enrolling, setEnrolling] = useState(false);
  const [enrollPassword, setEnrollPassword] = useState("");
  const [enrollment, setEnrollment] = useState(null); // { manualEntryKey, qrCodePngBase64 }
  const [enrollCode, setEnrollCode] = useState("");
  const [busy, setBusy] = useState(false);

  // Disable flow state.
  const [disabling, setDisabling] = useState(false);
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");

  function loadStatus() {
    setError("");
    adminRequest("/2fa/status")
      .then(setStatus)
      .catch((err) => setError(err.message));
  }

  useEffect(loadStatus, []);

  async function startEnrollment(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await adminRequest("/2fa/enroll/start", { method: "POST", body: { password: enrollPassword } });
      setEnrollment(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmEnrollment(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await adminRequest("/2fa/enroll/verify", { method: "POST", body: { code: enrollCode } });
      resetEnrollment();
      loadStatus();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function resetEnrollment() {
    setEnrolling(false);
    setEnrollPassword("");
    setEnrollment(null);
    setEnrollCode("");
  }

  async function submitDisable(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await adminRequest("/2fa/disable", { method: "POST", body: { password: disablePassword, code: disableCode } });
      setDisabling(false);
      setDisablePassword("");
      setDisableCode("");
      loadStatus();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tw:max-w-md">
      <PageHeader title="Security" description="Two-factor authentication for your own admin account." />
      {error && <Alert tone="danger" className="tw:mb-3">{error}</Alert>}

      {!status && !error && <LoadingState />}

      {status && !enrolling && !disabling && (
        <Card>
          <div className="tw:flex tw:items-center tw:justify-between">
            <div>
              <div className="tw:text-sm tw:font-medium tw:text-text-primary">Two-factor authentication</div>
              <div className="tw:text-xs tw:text-text-secondary">
                {status.enabled ? "Enabled - a code is required at sign-in." : "Not enabled."}
              </div>
            </div>
            {status.enabled ? (
              <DangerButton onClick={() => setDisabling(true)}>Disable</DangerButton>
            ) : (
              <PrimaryButton onClick={() => setEnrolling(true)}>Enable</PrimaryButton>
            )}
          </div>
        </Card>
      )}

      {enrolling && !enrollment && (
        <form onSubmit={startEnrollment} className="tw:flex tw:flex-col tw:gap-3">
          <p className="tw:text-sm tw:text-text-secondary">Confirm your password to start enrollment.</p>
          <FormField label="Password" htmlFor="enroll-password">
            <TextInput id="enroll-password" type="password" value={enrollPassword} onChange={(e) => setEnrollPassword(e.target.value)} autoFocus required />
          </FormField>
          <div className="tw:flex tw:gap-2">
            <PrimaryButton type="submit" disabled={busy}>{busy ? "Starting..." : "Continue"}</PrimaryButton>
            <SecondaryButton type="button" onClick={resetEnrollment}>Cancel</SecondaryButton>
          </div>
        </form>
      )}

      {enrollment && (
        <form onSubmit={confirmEnrollment} className="tw:flex tw:flex-col tw:gap-3">
          <p className="tw:text-sm tw:text-text-secondary">
            Scan this with Google Authenticator (or any TOTP app), then enter the 6-digit code it shows.
          </p>
          <img
            src={`data:image/png;base64,${enrollment.qrCodePngBase64}`}
            alt="Two-factor QR code"
            width={200}
            height={200}
            className="tw:rounded-md tw:border tw:border-admin-border tw:p-2"
          />
          <details>
            <summary className="tw:cursor-pointer tw:text-sm tw:text-text-secondary">Can&apos;t scan? Enter manually</summary>
            <code className="tw:mt-2 tw:block tw:break-all tw:rounded-md tw:bg-ivory tw:p-2 tw:text-sm">
              {enrollment.manualEntryKey}
            </code>
          </details>
          <FormField label="Authentication code" htmlFor="enroll-code">
            <TextInput
              id="enroll-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
              value={enrollCode} onChange={(e) => setEnrollCode(e.target.value.replace(/\D/g, ""))} required
            />
          </FormField>
          <div className="tw:flex tw:gap-2">
            <PrimaryButton type="submit" disabled={busy || enrollCode.length !== 6}>{busy ? "Activating..." : "Activate"}</PrimaryButton>
            <SecondaryButton type="button" onClick={resetEnrollment}>Cancel</SecondaryButton>
          </div>
        </form>
      )}

      {disabling && (
        <form onSubmit={submitDisable} className="tw:flex tw:flex-col tw:gap-3">
          <p className="tw:text-sm tw:text-text-secondary">Confirm your password and a current authentication code to disable two-factor authentication.</p>
          <FormField label="Password" htmlFor="disable-password">
            <TextInput id="disable-password" type="password" value={disablePassword} onChange={(e) => setDisablePassword(e.target.value)} autoFocus required />
          </FormField>
          <FormField label="Authentication code" htmlFor="disable-code">
            <TextInput
              id="disable-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
              value={disableCode} onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, ""))} required
            />
          </FormField>
          <div className="tw:flex tw:gap-2">
            <DangerButton type="submit" disabled={busy || disableCode.length !== 6}>
              {busy ? "Disabling..." : "Disable two-factor authentication"}
            </DangerButton>
            <SecondaryButton
              type="button"
              onClick={() => {
                setDisabling(false);
                setDisablePassword("");
                setDisableCode("");
              }}
            >
              Cancel
            </SecondaryButton>
          </div>
        </form>
      )}
    </div>
  );
}
