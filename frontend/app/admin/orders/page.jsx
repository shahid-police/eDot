"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminRequest, formatDateTime, ORDER_STATUSES } from "@/lib/admin/api";
import { formatPrice } from "@/lib/format/price";
import PageHeader from "@/components/admin/ui/PageHeader";
import { TextInput, SelectInput } from "@/components/admin/ui/FormField";
import { SecondaryButton } from "@/components/admin/ui/Button";
import DataTable from "@/components/admin/ui/DataTable";
import Pagination from "@/components/admin/ui/Pagination";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { LoadingState, ErrorState, EmptyState } from "@/components/admin/ui/States";

const PAGE_SIZE = 25;

export default function AdminOrdersPage() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    adminRequest("/orders", { query: { status, search: query, page, pageSize: PAGE_SIZE } })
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
      <PageHeader title="Orders" description="All storefront orders, guest and registered." />

      <div className="tw:mb-3 tw:flex tw:flex-wrap tw:items-center tw:gap-2">
        <SelectInput className="tw:w-auto" value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </SelectInput>
        <form onSubmit={applySearch} className="tw:flex tw:gap-2">
          <TextInput className="tw:max-w-xs" placeholder="Order number, email or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
          <SecondaryButton type="submit">Search</SecondaryButton>
        </form>
      </div>

      {error && <ErrorState message={error} />}
      {!result && !error && <LoadingState />}

      {result && (
        <>
          {result.items.length === 0 ? (
            <EmptyState message="No orders match." />
          ) : (
            <DataTable>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Placed</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th className="tw:text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((o) => (
                  <tr key={o.id}>
                    <td><Link href={`/admin/orders/${o.id}`} className="tw:font-medium tw:text-chocolate tw:hover:underline">{o.orderNumber}</Link></td>
                    <td>{formatDateTime(o.createdAt)}</td>
                    <td>{o.email}</td>
                    <td><StatusBadge status={o.status} /></td>
                    <td><StatusBadge status={o.paymentStatus} /></td>
                    <td className="tw:text-right">{formatPrice(o.grandTotal)}</td>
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
