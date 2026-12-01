"use client";

import { useEffect, useState } from "react";
import { adminRequest } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import Card from "@/components/admin/ui/Card";
import FormField, { TextInput } from "@/components/admin/ui/FormField";
import Button, { SecondaryButton } from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";
import DataTable from "@/components/admin/ui/DataTable";
import Pagination from "@/components/admin/ui/Pagination";
import { LoadingState, ErrorState, EmptyState } from "@/components/admin/ui/States";

const PAGE_SIZE = 25;

export default function AdminWalletsPage() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const [adjusting, setAdjusting] = useState(null); // { customerId, direction }
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    adminRequest("/wallet/balances", { query: { search: query, page, pageSize: PAGE_SIZE } })
      .then((data) => active && setResult(data))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [query, page, reload]);

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }

  function startAdjust(customerId, direction) {
    setAdjusting({ customerId, direction });
    setAmount("");
    setReason("");
    setFormError("");
  }

  async function submitAdjustment(event) {
    event.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      const path = `/wallet/balances/${adjusting.customerId}/${adjusting.direction}`;
      await adminRequest(path, { method: "POST", body: { amount: Number(amount), reason: reason.trim() } });
      setAdjusting(null);
      setReload((n) => n + 1);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE)) : 1;

  return (
    <div>
      <PageHeader title="Customer Wallets" description="Store-credit balances and manual adjustments." />

      <form onSubmit={applySearch} className="tw:mb-3 tw:flex tw:flex-wrap tw:items-center tw:gap-2">
        <TextInput className="tw:max-w-xs" placeholder="Name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        <SecondaryButton type="submit">Search</SecondaryButton>
      </form>

      {adjusting && (
        <Card title={`${adjusting.direction === "credit" ? "Credit" : "Debit"} wallet for customer #${adjusting.customerId}`} className="tw:mb-4">
          <form onSubmit={submitAdjustment} className="tw:flex tw:flex-col tw:gap-3">
            {formError && <Alert tone="danger">{formError}</Alert>}
            <div className="tw:grid tw:grid-cols-1 tw:gap-3 tw:md:grid-cols-3">
              <FormField label="Amount" className="tw:md:col-span-1">
                <TextInput type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
              </FormField>
              <FormField label="Reason" className="tw:md:col-span-2">
                <TextInput value={reason} onChange={(e) => setReason(e.target.value)} required maxLength={500} />
              </FormField>
            </div>
            <div className="tw:flex tw:gap-2">
              <Button type="submit" variant={adjusting.direction === "credit" ? "success" : "danger"} disabled={busy}>
                {busy ? "Saving..." : "Confirm"}
              </Button>
              <SecondaryButton type="button" onClick={() => setAdjusting(null)}>Cancel</SecondaryButton>
            </div>
          </form>
        </Card>
      )}

      {error && <ErrorState message={error} />}
      {!result && !error && <LoadingState />}

      {result && (
        <>
          {result.items.length === 0 ? (
            <EmptyState message="No wallets with activity yet." />
          ) : (
            <DataTable>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Email</th>
                  <th className="tw:text-right">Available balance</th>
                  <th className="tw:text-right">Total credited</th>
                  <th className="tw:text-right">Total redeemed</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {result.items.map((w) => (
                  <tr key={w.customerId}>
                    <td>{w.customerName}</td>
                    <td>{w.customerEmail}</td>
                    <td className="tw:text-right">{w.availableBalance.toLocaleString()}</td>
                    <td className="tw:text-right">{w.totalCredited.toLocaleString()}</td>
                    <td className="tw:text-right">{w.totalRedeemed.toLocaleString()}</td>
                    <td>{w.status}</td>
                    <td className="tw:text-right">
                      <div className="tw:flex tw:justify-end tw:gap-1">
                        <Button variant="outlineSuccess" onClick={() => startAdjust(w.customerId, "credit")}>Credit</Button>
                        <Button variant="outlineDanger" onClick={() => startAdjust(w.customerId, "debit")}>Debit</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
          <Pagination page={page} totalPages={totalPages} onPrevious={() => setPage(page - 1)} onNext={() => setPage(page + 1)} />
        </>
      )}
    </div>
  );
}
