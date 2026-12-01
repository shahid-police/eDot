"use client";

import { useEffect, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import StatCard from "@/components/admin/ui/StatCard";
import Card from "@/components/admin/ui/Card";
import FormField, { TextInput } from "@/components/admin/ui/FormField";
import { PrimaryButton } from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";
import { LoadingState } from "@/components/admin/ui/States";

export default function AdminWalletSettingsPage() {
  const [settings, setSettings] = useState(null);
  const [liability, setLiability] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([adminRequest("/wallet/settings"), adminRequest("/wallet/liability")])
      .then(([settingsData, liabilityData]) => {
        setSettings(settingsData);
        setLiability(liabilityData);
        setForm({
          rewardPercentage: String(settingsData.rewardPercentage),
          minimumEligiblePurchaseAmount: settingsData.minimumEligiblePurchaseAmount ?? "",
          maximumRewardPerOrder: settingsData.maximumRewardPerOrder ?? "",
          maximumRedemptionPercentagePerOrder: settingsData.maximumRedemptionPercentagePerOrder ?? "",
          returnWindowDays: String(settingsData.returnWindowDays),
          isWalletActive: settingsData.isWalletActive,
        });
      })
      .catch((err) => setError(err.message));
  }, []);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const updated = await adminRequest("/wallet/settings", {
        method: "PUT",
        body: {
          rewardPercentage: Number(form.rewardPercentage),
          minimumEligiblePurchaseAmount: form.minimumEligiblePurchaseAmount === "" ? null : Number(form.minimumEligiblePurchaseAmount),
          maximumRewardPerOrder: form.maximumRewardPerOrder === "" ? null : Number(form.maximumRewardPerOrder),
          maximumRedemptionPercentagePerOrder: form.maximumRedemptionPercentagePerOrder === "" ? null : Number(form.maximumRedemptionPercentagePerOrder),
          returnWindowDays: Number(form.returnWindowDays),
          isWalletActive: form.isWalletActive,
        },
      });
      setSettings(updated);
      setSuccess("Wallet settings saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!form) {
    return <LoadingState label={error || "Loading..."} />;
  }

  return (
    <div>
      <PageHeader title="Wallet & Loyalty Settings" description="Store-credit reward policy and outstanding liability." />

      {liability && (
        <div className="tw:mb-6 tw:grid tw:grid-cols-2 tw:gap-3 tw:md:grid-cols-4">
          <StatCard label="Outstanding liability" value={liability.totalOutstandingBalance.toLocaleString()} icon="icon-credit-card" tone="danger" />
          <StatCard label="Wallets with activity" value={liability.walletCount} icon="icon-user-2" tone="info" />
          <StatCard label="Ever credited" value={liability.totalEverCredited.toLocaleString()} icon="icon-gift" tone="success" />
          <StatCard label="Ever redeemed" value={liability.totalEverRedeemed.toLocaleString()} icon="icon-return" tone="gold" />
        </div>
      )}

      <Card className="tw:max-w-xl">
        <form onSubmit={save} className="tw:flex tw:flex-col tw:gap-3">
          {error && <Alert tone="danger">{error}</Alert>}
          {success && <Alert tone="success">{success}</Alert>}

          <label className="tw:flex tw:items-center tw:gap-2 tw:text-sm tw:text-text-primary">
            <input
              type="checkbox"
              className="tw:h-4 tw:w-4 tw:accent-gold"
              checked={form.isWalletActive}
              onChange={(e) => setForm((f) => ({ ...f, isWalletActive: e.target.checked }))}
            />
            Wallet is active
          </label>

          <FormField label="Reward percentage">
            <TextInput
              type="number" min="0" max="100" step="0.01"
              value={form.rewardPercentage}
              onChange={(e) => setForm((f) => ({ ...f, rewardPercentage: e.target.value }))}
              required
            />
          </FormField>

          <FormField label="Minimum eligible purchase amount (optional)">
            <TextInput
              type="number" min="0" step="0.01"
              value={form.minimumEligiblePurchaseAmount}
              onChange={(e) => setForm((f) => ({ ...f, minimumEligiblePurchaseAmount: e.target.value }))}
            />
          </FormField>

          <FormField label="Maximum reward per order (optional)">
            <TextInput
              type="number" min="0" step="0.01"
              value={form.maximumRewardPerOrder}
              onChange={(e) => setForm((f) => ({ ...f, maximumRewardPerOrder: e.target.value }))}
            />
          </FormField>

          <FormField label="Maximum redemption % of order (optional)">
            <TextInput
              type="number" min="0" max="100" step="0.01"
              value={form.maximumRedemptionPercentagePerOrder}
              onChange={(e) => setForm((f) => ({ ...f, maximumRedemptionPercentagePerOrder: e.target.value }))}
            />
          </FormField>

          <FormField label="Return window (days before a reward becomes available)">
            <TextInput
              type="number" min="0"
              value={form.returnWindowDays}
              onChange={(e) => setForm((f) => ({ ...f, returnWindowDays: e.target.value }))}
              required
            />
          </FormField>

          <div className="tw:flex tw:items-center tw:gap-3">
            <PrimaryButton type="submit" disabled={busy}>{busy ? "Saving..." : "Save settings"}</PrimaryButton>
            {settings && <span className="tw:text-xs tw:text-text-secondary">Last updated {formatDateTime(settings.updatedAt)}</span>}
          </div>
        </form>
      </Card>
    </div>
  );
}
