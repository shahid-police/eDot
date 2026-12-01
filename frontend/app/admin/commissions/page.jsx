"use client";

import { useEffect, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import StatCard from "@/components/admin/ui/StatCard";
import { SelectInput } from "@/components/admin/ui/FormField";
import Button from "@/components/admin/ui/Button";
import DataTable from "@/components/admin/ui/DataTable";
import Pagination from "@/components/admin/ui/Pagination";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { LoadingState, ErrorState, EmptyState } from "@/components/admin/ui/States";

const PAGE_SIZE = 25;
const STATUSES = ["Pending", "Approved", "Payable", "PartiallyPaid", "Paid", "Reversed", "Cancelled"];

const STATUS_TONE = {
  Pending: "neutral",
  Approved: "info",
  Payable: "info",
  PartiallyPaid: "warning",
  Paid: "success",
  Reversed: "danger",
  Cancelled: "neutral",
};

export default function AdminCommissionsPage() {
  const [summary, setSummary] = useState(null);
  const [summaryError, setSummaryError] = useState("");

  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    adminRequest("/commissions/summary").then(setSummary).catch((err) => setSummaryError(err.message));
  }, [reload]);

  useEffect(() => {
    let active = true;
    adminRequest("/commissions", { query: { status, page, pageSize: PAGE_SIZE } })
      .then((data) => active && setResult(data))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [status, page, reload]);

  async function approve(commission) {
    setBusyId(commission.id);
    setError("");
    try {
      await adminRequest(`/commissions/${commission.id}/approve`, { method: "POST" });
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function markPayable(commission) {
    setBusyId(commission.id);
    setError("");
    try {
      await adminRequest(`/commissions/${commission.id}/mark-payable`, { method: "POST" });
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function reverse(commission) {
    const remarks = window.prompt("Reason for reversing this commission:");
    if (!remarks || !remarks.trim()) return;
    setBusyId(commission.id);
    setError("");
    try {
      await adminRequest(`/commissions/${commission.id}/reverse`, { method: "POST", body: { remarks: remarks.trim() } });
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function cancel(commission) {
    const remarks = window.prompt("Reason for cancelling this commission:");
    if (!remarks || !remarks.trim()) return;
    setBusyId(commission.id);
    setError("");
    try {
      await adminRequest(`/commissions/${commission.id}/cancel`, { method: "POST", body: { remarks: remarks.trim() } });
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE)) : 1;

  const stats = summary && [
    ["Pending", summary.pendingCount, summary.pendingAmount, "icon-clip-board", "neutral"],
    ["Approved", summary.approvedCount, null, "icon-check-circle", "info"],
    ["Payable", summary.payableCount, summary.payableAmount, "icon-credit-card", "info"],
    ["Paid", summary.paidCount, summary.paidAmount, "icon-diamond", "success"],
    ["Reversed", summary.reversedCount, null, "icon-return", "danger"],
    ["Cancelled", summary.cancelledCount, null, "icon-close", "neutral"],
  ];

  return (
    <div>
      <PageHeader title="Promoter Commissions" description="Commission ledger earned on attributed orders." />

      {summaryError && <ErrorState message={summaryError} />}
      {stats && (
        <div className="tw:mb-6 tw:grid tw:grid-cols-2 tw:gap-3 tw:md:grid-cols-3 tw:xl:grid-cols-6">
          {stats.map(([label, count, amount, icon, tone]) => (
            <StatCard key={label} label={label} value={amount != null ? `${count} (${amount.toLocaleString()} PKR)` : count} icon={icon} tone={tone} />
          ))}
        </div>
      )}

      <div className="tw:mb-3 tw:flex tw:flex-wrap tw:gap-2">
        <SelectInput className="tw:w-auto" value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </SelectInput>
      </div>

      {error && <ErrorState message={error} />}
      {!result && !error && <LoadingState />}

      {result && (
        <>
          {result.items.length === 0 ? (
            <EmptyState message="No commissions match." />
          ) : (
            <DataTable>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Promoter</th>
                  <th>Code</th>
                  <th className="tw:text-right">Eligible amount</th>
                  <th className="tw:text-right">%</th>
                  <th className="tw:text-right">Commission</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {result.items.map((c) => (
                  <tr key={c.id}>
                    <td>{c.orderNumber} <span className="tw:text-xs tw:text-text-secondary">({c.orderStatus})</span></td>
                    <td>{c.promoterName}</td>
                    <td className="tw:font-mono">{c.promoCode}</td>
                    <td className="tw:text-right">{c.eligibleSaleAmount.toLocaleString()}</td>
                    <td className="tw:text-right">{c.commissionPercentageSnapshot}%</td>
                    <td className="tw:text-right">{c.commissionAmount.toLocaleString()}</td>
                    <td>
                      <StatusBadge status={c.status} tone={STATUS_TONE[c.status]} />
                      {c.remarks && <div className="tw:mt-1 tw:text-xs tw:text-text-secondary">{c.remarks}</div>}
                    </td>
                    <td>{formatDateTime(c.createdAt)}</td>
                    <td className="tw:text-right">
                      <div className="tw:flex tw:flex-wrap tw:justify-end tw:gap-1">
                        {c.status === "Pending" && (
                          <Button variant="secondary" disabled={busyId === c.id} onClick={() => approve(c)}>Approve</Button>
                        )}
                        {(c.status === "Pending" || c.status === "Approved") && (
                          <Button variant="info" disabled={busyId === c.id} onClick={() => markPayable(c)}>Mark payable</Button>
                        )}
                        {["Pending", "Approved", "Payable", "PartiallyPaid"].includes(c.status) && (
                          <>
                            <Button variant="outlineDanger" disabled={busyId === c.id} onClick={() => reverse(c)}>Reverse</Button>
                            <Button variant="secondary" disabled={busyId === c.id} onClick={() => cancel(c)}>Cancel</Button>
                          </>
                        )}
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
