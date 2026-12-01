"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";
import { SecondaryButton } from "@/components/admin/ui/Button";
import Button from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";
import DataTable from "@/components/admin/ui/DataTable";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { LoadingState, ErrorState, EmptyState } from "@/components/admin/ui/States";

const STATUSES = ["Active", "Suspended", "Deactivated"];

export default function AdminVendorDetailPage() {
  const { id } = useParams();
  const [vendor, setVendor] = useState(null);
  const [submissions, setSubmissions] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetPassword, setResetPassword] = useState(null);

  const load = useCallback(() => {
    adminRequest(`/vendors/${id}`).then(setVendor).catch((err) => setError(err.message));
    adminRequest("/vendor-submissions", { query: { vendorId: id, pageSize: 50 } }).then(setSubmissions).catch(() => {});
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (error) return <ErrorState message={error} />;
  if (!vendor) return <LoadingState />;

  async function setStatus(status) {
    setBusy(true);
    setNotice("");
    try {
      await adminRequest(`/vendors/${id}/status`, { method: "PUT", body: { status } });
      setNotice(`Status set to ${status}.`);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function resetCredentials() {
    if (!window.confirm("Reset this vendor's password and sign them out of all sessions?")) return;
    setBusy(true);
    try {
      const result = await adminRequest(`/vendors/${id}/reset-credentials`, { method: "POST" });
      setResetPassword(result.temporaryPassword);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const fields = [
    ["Contact", vendor.contactPerson],
    ["Phone", vendor.phone],
    ["Address", vendor.address ?? "-"],
    ["City", vendor.city ?? "-"],
    ["Remarks", vendor.adminRemarks ?? "-"],
  ];

  return (
    <div>
      <h1 className="tw:mb-1 tw:text-xl tw:font-semibold tw:text-text-primary">{vendor.shopName}</h1>
      <p className="tw:mb-4 tw:text-sm tw:text-text-secondary">
        Code <code>{vendor.vendorCode}</code> &middot; {vendor.email} &middot; Created {formatDateTime(vendor.createdAt)}
      </p>

      <div className="tw:grid tw:grid-cols-1 tw:gap-6 tw:md:grid-cols-12">
        <div className="tw:md:col-span-5">
          <h2 className="tw:mb-2 tw:text-sm tw:font-semibold tw:text-text-primary">Profile</h2>
          <dl className="tw:mb-4 tw:text-sm">
            {fields.map(([label, value]) => (
              <div key={label} className="tw:flex tw:gap-2 tw:border-b tw:border-admin-border tw:py-1.5 tw:last:border-b-0">
                <dt className="tw:w-28 tw:flex-shrink-0 tw:text-text-secondary">{label}</dt>
                <dd className="tw:text-text-primary">{value}</dd>
              </div>
            ))}
            <div className="tw:flex tw:items-center tw:gap-2 tw:border-b tw:border-admin-border tw:py-1.5">
              <dt className="tw:w-28 tw:flex-shrink-0 tw:text-text-secondary">Status</dt>
              <dd><StatusBadge status={vendor.status} /></dd>
            </div>
          </dl>

          {notice && <Alert tone="success" className="tw:mb-3">{notice}</Alert>}
          {resetPassword && (
            <Alert tone="success" className="tw:mb-3">
              New temporary password (communicate securely - shown once): <code>{resetPassword}</code>
            </Alert>
          )}

          <div className="tw:mb-2 tw:flex tw:flex-wrap tw:gap-2">
            {STATUSES.filter((s) => s !== vendor.status).map((s) => (
              <Button key={s} variant="secondary" disabled={busy} onClick={() => setStatus(s)}>Set {s}</Button>
            ))}
          </div>
          <SecondaryButton disabled={busy} onClick={resetCredentials}>Reset credentials</SecondaryButton>
        </div>

        <div className="tw:md:col-span-7">
          <h2 className="tw:mb-2 tw:text-sm tw:font-semibold tw:text-text-primary">Submissions</h2>
          {submissions && (
            submissions.items.length === 0 ? (
              <EmptyState message="No submissions yet." />
            ) : (
              <DataTable>
                <thead><tr><th>Product</th><th>Status</th><th>Submitted</th></tr></thead>
                <tbody>
                  {submissions.items.map((s) => (
                    <tr key={s.id}>
                      <td><Link href={`/admin/vendor-submissions/${s.id}`} className="tw:font-medium tw:text-chocolate tw:hover:underline">{s.productName}</Link></td>
                      <td><StatusBadge status={s.status} /></td>
                      <td>{formatDateTime(s.submittedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )
          )}
        </div>
      </div>
    </div>
  );
}
