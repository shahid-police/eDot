"use client";

import { useEffect, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import Card from "@/components/admin/ui/Card";
import FormField, { TextInput, SelectInput } from "@/components/admin/ui/FormField";
import Button, { PrimaryButton } from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";
import DataTable from "@/components/admin/ui/DataTable";
import Pagination from "@/components/admin/ui/Pagination";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { LoadingState, ErrorState, EmptyState } from "@/components/admin/ui/States";

const PAGE_SIZE = 25;
const PAYMENT_METHODS = ["BankTransfer", "EasyPaisa", "JazzCash", "Cash", "Other"];

export default function AdminPromoterPaymentsPage() {
  const [promoters, setPromoters] = useState([]);
  const [promoterId, setPromoterId] = useState("");
  const [balance, setBalance] = useState(null);
  const [balanceError, setBalanceError] = useState("");

  const [selected, setSelected] = useState({}); // commissionId -> amount string
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState("BankTransfer");
  const [transactionReference, setTransactionReference] = useState("");
  const [remarks, setRemarks] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [listError, setListError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    adminRequest("/promoters", { query: { pageSize: 200 } }).then((d) => setPromoters(d.items)).catch(() => {});
  }, []);

  function loadBalance(id) {
    setBalance(null);
    setBalanceError("");
    setSelected({});
    if (!id) return;
    adminRequest(`/promoter-payments/balance/${id}`).then(setBalance).catch((err) => setBalanceError(err.message));
  }

  useEffect(() => {
    let active = true;
    adminRequest("/promoter-payments", { query: { promoterId: promoterId || undefined, page, pageSize: PAGE_SIZE } })
      .then((data) => active && setResult(data))
      .catch((err) => active && setListError(err.message));
    return () => { active = false; };
  }, [promoterId, page, reload]);

  function toggleCommission(commission) {
    setSelected((current) => {
      const next = { ...current };
      if (commission.commissionId in next) {
        delete next[commission.commissionId];
      } else {
        next[commission.commissionId] = String(commission.remainingAmount);
      }
      return next;
    });
  }

  function updateAmount(commissionId, value) {
    setSelected((current) => ({ ...current, [commissionId]: value }));
  }

  const selectedTotal = Object.values(selected).reduce((sum, v) => sum + (Number(v) || 0), 0);

  async function submitPayment(event) {
    event.preventDefault();
    setFormError("");
    const allocations = Object.entries(selected)
      .map(([commissionId, amount]) => ({ commissionId: Number(commissionId), amount: Number(amount) }))
      .filter((a) => a.amount > 0);
    if (allocations.length === 0) {
      setFormError("Select at least one commission and amount to pay.");
      return;
    }
    setBusy(true);
    try {
      await adminRequest("/promoter-payments", {
        method: "POST",
        body: {
          promoterId: Number(promoterId),
          paymentDate: new Date(paymentDate).toISOString(),
          paymentMethod,
          transactionReference: transactionReference.trim() || null,
          remarks: remarks.trim() || null,
          allocations,
        },
      });
      setTransactionReference("");
      setRemarks("");
      loadBalance(promoterId);
      setReload((n) => n + 1);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function voidPayment(payment) {
    const voidRemarks = window.prompt("Reason for voiding this payment:");
    if (!voidRemarks || !voidRemarks.trim()) return;
    try {
      await adminRequest(`/promoter-payments/${payment.id}/void`, { method: "POST", body: { remarks: voidRemarks.trim() } });
      setReload((n) => n + 1);
      if (promoterId) loadBalance(promoterId);
    } catch (err) {
      setListError(err.message);
    }
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE)) : 1;

  return (
    <div>
      <PageHeader title="Promoter Payments" description="Settle payable commissions and track payment history." />

      <FormField label="Promoter" className="tw:mb-4 tw:max-w-xs">
        <SelectInput
          value={promoterId}
          onChange={(e) => { setPromoterId(e.target.value); setPage(1); loadBalance(e.target.value); }}
        >
          <option value="">Choose a promoter...</option>
          {promoters.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </SelectInput>
      </FormField>

      {balanceError && <ErrorState message={balanceError} />}

      {balance && (
        <Card className="tw:mb-6">
          <div className="tw:mb-3 tw:flex tw:items-center tw:justify-between">
            <h2 className="tw:text-sm tw:font-semibold tw:text-text-primary">{balance.promoterName} - outstanding balance</h2>
            <span className="tw:text-lg tw:font-semibold tw:text-chocolate">{balance.outstandingBalance.toLocaleString()} PKR</span>
          </div>

          {balance.payableCommissions.length === 0 && <EmptyState message="Nothing payable right now." />}

          {balance.payableCommissions.length > 0 && (
            <>
              <DataTable>
                <thead>
                  <tr>
                    <th />
                    <th>Order</th>
                    <th className="tw:text-right">Commission</th>
                    <th className="tw:text-right">Already paid</th>
                    <th className="tw:text-right">Remaining</th>
                    <th className="tw:text-right">Pay amount</th>
                  </tr>
                </thead>
                <tbody>
                  {balance.payableCommissions.map((c) => (
                    <tr key={c.commissionId}>
                      <td>
                        <input type="checkbox" className="tw:h-4 tw:w-4 tw:accent-gold" checked={c.commissionId in selected} onChange={() => toggleCommission(c)} />
                      </td>
                      <td>{c.orderNumber}</td>
                      <td className="tw:text-right">{c.commissionAmount.toLocaleString()}</td>
                      <td className="tw:text-right">{c.allocatedAmount.toLocaleString()}</td>
                      <td className="tw:text-right">{c.remainingAmount.toLocaleString()}</td>
                      <td className="tw:text-right">
                        <TextInput
                          type="number" min="0.01" max={c.remainingAmount} step="0.01"
                          className="tw:w-28"
                          disabled={!(c.commissionId in selected)}
                          value={selected[c.commissionId] ?? ""}
                          onChange={(e) => updateAmount(c.commissionId, e.target.value)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>

              <form onSubmit={submitPayment} className="tw:mt-3 tw:grid tw:grid-cols-2 tw:gap-3 tw:md:grid-cols-5 tw:md:items-end">
                {formError && <div className="tw:col-span-2 tw:md:col-span-5"><Alert tone="danger">{formError}</Alert></div>}
                <FormField label="Payment date">
                  <TextInput type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} required />
                </FormField>
                <FormField label="Method">
                  <SelectInput value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                    {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                  </SelectInput>
                </FormField>
                <FormField label="Transaction reference (optional)">
                  <TextInput value={transactionReference} onChange={(e) => setTransactionReference(e.target.value)} maxLength={100} />
                </FormField>
                <FormField label="Remarks (optional)">
                  <TextInput value={remarks} onChange={(e) => setRemarks(e.target.value)} maxLength={1000} />
                </FormField>
                <PrimaryButton type="submit" disabled={busy || selectedTotal <= 0} className="tw:w-full">
                  {busy ? "Saving..." : `Pay ${selectedTotal.toLocaleString()}`}
                </PrimaryButton>
              </form>
            </>
          )}
        </Card>
      )}

      <h2 className="tw:mb-2 tw:text-sm tw:font-semibold tw:text-text-primary">Payment history</h2>
      {listError && <ErrorState message={listError} />}
      {!result && !listError && <LoadingState />}

      {result && (
        <>
          {result.items.length === 0 ? (
            <EmptyState message="No payments recorded yet." />
          ) : (
            <DataTable>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Promoter</th>
                  <th className="tw:text-right">Amount</th>
                  <th>Method</th>
                  <th>Transaction ref</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Allocations</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {result.items.map((p) => (
                  <tr key={p.id}>
                    <td className="tw:font-mono">{p.paymentReference}</td>
                    <td>{p.promoterName}</td>
                    <td className="tw:text-right">{p.totalPaymentAmount.toLocaleString()}</td>
                    <td>{p.paymentMethod}</td>
                    <td>{p.transactionReference ?? "-"}</td>
                    <td>{formatDateTime(p.paymentDate)}</td>
                    <td>
                      <StatusBadge status={p.status} tone={p.status === "Voided" ? "danger" : "success"} />
                      {p.remarks && <div className="tw:mt-1 tw:text-xs tw:text-text-secondary">{p.remarks}</div>}
                    </td>
                    <td className="tw:text-xs">
                      {p.allocations.map((a) => (
                        <div key={a.commissionId}>{a.orderNumber}: {a.amount.toLocaleString()}</div>
                      ))}
                    </td>
                    <td className="tw:text-right">
                      {p.status !== "Voided" && (
                        <Button variant="outlineDanger" onClick={() => voidPayment(p)}>Void</Button>
                      )}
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
