"use client";

import { useEffect, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";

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
    return <p>{error || "Loading..."}</p>;
  }

  return (
    <div>
      <h1 className="h4 mb-3">Wallet &amp; Loyalty Settings</h1>

      {liability && (
        <div className="row g-3 mb-4">
          <div className="col-md-3">
            <div className="border rounded p-3 text-center">
              <div className="text-muted small">Outstanding liability</div>
              <div className="fs-5 fw-semibold">{liability.totalOutstandingBalance.toLocaleString()}</div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="border rounded p-3 text-center">
              <div className="text-muted small">Wallets with activity</div>
              <div className="fs-5">{liability.walletCount}</div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="border rounded p-3 text-center">
              <div className="text-muted small">Ever credited</div>
              <div className="fs-5">{liability.totalEverCredited.toLocaleString()}</div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="border rounded p-3 text-center">
              <div className="text-muted small">Ever redeemed</div>
              <div className="fs-5">{liability.totalEverRedeemed.toLocaleString()}</div>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={save} className="border rounded p-3" style={{ maxWidth: 600 }}>
        {error && <div className="alert alert-danger py-2">{error}</div>}
        {success && <div className="alert alert-success py-2">{success}</div>}

        <div className="form-check form-switch mb-3">
          <input
            className="form-check-input"
            type="checkbox"
            id="wallet-active"
            checked={form.isWalletActive}
            onChange={(e) => setForm((f) => ({ ...f, isWalletActive: e.target.checked }))}
          />
          <label className="form-check-label" htmlFor="wallet-active">Wallet is active</label>
        </div>

        <div className="mb-3">
          <label className="form-label small">Reward percentage</label>
          <input
            type="number" min="0" max="100" step="0.01"
            className="form-control form-control-sm"
            value={form.rewardPercentage}
            onChange={(e) => setForm((f) => ({ ...f, rewardPercentage: e.target.value }))}
            required
          />
        </div>

        <div className="mb-3">
          <label className="form-label small">Minimum eligible purchase amount (optional)</label>
          <input
            type="number" min="0" step="0.01"
            className="form-control form-control-sm"
            value={form.minimumEligiblePurchaseAmount}
            onChange={(e) => setForm((f) => ({ ...f, minimumEligiblePurchaseAmount: e.target.value }))}
          />
        </div>

        <div className="mb-3">
          <label className="form-label small">Maximum reward per order (optional)</label>
          <input
            type="number" min="0" step="0.01"
            className="form-control form-control-sm"
            value={form.maximumRewardPerOrder}
            onChange={(e) => setForm((f) => ({ ...f, maximumRewardPerOrder: e.target.value }))}
          />
        </div>

        <div className="mb-3">
          <label className="form-label small">Maximum redemption % of order (optional)</label>
          <input
            type="number" min="0" max="100" step="0.01"
            className="form-control form-control-sm"
            value={form.maximumRedemptionPercentagePerOrder}
            onChange={(e) => setForm((f) => ({ ...f, maximumRedemptionPercentagePerOrder: e.target.value }))}
          />
        </div>

        <div className="mb-3">
          <label className="form-label small">Return window (days before a reward becomes available)</label>
          <input
            type="number" min="0"
            className="form-control form-control-sm"
            value={form.returnWindowDays}
            onChange={(e) => setForm((f) => ({ ...f, returnWindowDays: e.target.value }))}
            required
          />
        </div>

        <button type="submit" className="btn btn-dark btn-sm" disabled={busy}>{busy ? "Saving..." : "Save settings"}</button>
        {settings && <span className="text-muted small ms-2">Last updated {formatDateTime(settings.updatedAt)}</span>}
      </form>
    </div>
  );
}
