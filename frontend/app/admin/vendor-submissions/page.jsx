"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import { TextInput, SelectInput } from "@/components/admin/ui/FormField";
import { SecondaryButton } from "@/components/admin/ui/Button";
import DataTable from "@/components/admin/ui/DataTable";
import Pagination from "@/components/admin/ui/Pagination";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { LoadingState, ErrorState, EmptyState } from "@/components/admin/ui/States";

const PAGE_SIZE = 25;
const STATUSES = ["PendingApproval", "Approved", "Rejected", "ReturnedForCorrection"];
const STATUS_TONE = {
  PendingApproval: "warning",
  Approved: "success",
  Rejected: "danger",
  ReturnedForCorrection: "info",
};

export default function AdminVendorSubmissionsPage() {
  const [status, setStatus] = useState("PendingApproval");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    adminRequest("/vendor-submissions", { query: { status, search: query, page, pageSize: PAGE_SIZE } })
      .then((data) => active && setResult(data))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [status, query, page]);

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE)) : 1;

  return (
    <div>
      <PageHeader title="Vendor Product Approvals" description="Review new product submissions from vendors." />

      <div className="tw:mb-3 tw:flex tw:flex-wrap tw:items-center tw:gap-2">
        <SelectInput className="tw:w-auto" value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </SelectInput>
        <form onSubmit={applySearch} className="tw:flex tw:gap-2">
          <TextInput className="tw:max-w-xs" placeholder="Product name or vendor code" value={search} onChange={(e) => setSearch(e.target.value)} />
          <SecondaryButton type="submit">Search</SecondaryButton>
        </form>
      </div>

      {error && <ErrorState message={error} />}
      {!result && !error && <LoadingState />}

      {result && (
        <>
          {result.items.length === 0 ? (
            <EmptyState message="No submissions match." />
          ) : (
            <DataTable>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Vendor</th>
                  <th>Category</th>
                  <th>Wholesale</th>
                  <th>Images</th>
                  <th>Submitted</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((s) => (
                  <tr key={s.id}>
                    <td><Link href={`/admin/vendor-submissions/${s.id}`} className="tw:font-medium tw:text-chocolate tw:hover:underline">{s.productName}</Link></td>
                    <td>{s.shopName} ({s.vendorCode})</td>
                    <td>{s.categoryName}</td>
                    <td>{s.wholesalePrice}</td>
                    <td>{s.images.length}</td>
                    <td>{formatDateTime(s.submittedAt)}</td>
                    <td><StatusBadge status={s.status} tone={STATUS_TONE[s.status]} /></td>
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
