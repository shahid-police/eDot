"use client";

import { useEffect, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import { TextInput } from "@/components/admin/ui/FormField";
import Button, { SecondaryButton } from "@/components/admin/ui/Button";
import DataTable from "@/components/admin/ui/DataTable";
import Pagination from "@/components/admin/ui/Pagination";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { LoadingState, ErrorState, EmptyState } from "@/components/admin/ui/States";

const PAGE_SIZE = 25;

export default function AdminCustomersPage() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    adminRequest("/customers", { query: { search: query, page, pageSize: PAGE_SIZE } })
      .then((data) => active && setResult(data))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [query, page, reload]);

  async function toggle(customer) {
    setError("");
    try {
      await adminRequest(`/customers/${customer.id}/status`, { method: "PUT", body: { isActive: !customer.isActive } });
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE)) : 1;

  return (
    <div>
      <PageHeader title="Customers" description="Registered storefront accounts." />

      <form onSubmit={applySearch} className="tw:mb-3 tw:flex tw:flex-wrap tw:items-center tw:gap-2">
        <TextInput className="tw:max-w-xs" placeholder="Email or name" value={search} onChange={(e) => setSearch(e.target.value)} />
        <SecondaryButton type="submit">Search</SecondaryButton>
      </form>

      {error && <ErrorState message={error} />}
      {!result && !error && <LoadingState />}

      {result && (
        <>
          {result.items.length === 0 ? (
            <EmptyState message="No customers match." />
          ) : (
            <DataTable>
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Name</th>
                  <th className="tw:text-right">Orders</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {result.items.map((c) => (
                  <tr key={c.id}>
                    <td>{c.email}</td>
                    <td>{c.firstName} {c.lastName}</td>
                    <td className="tw:text-right">{c.orderCount}</td>
                    <td>{formatDateTime(c.createdAt)}</td>
                    <td><StatusBadge status={c.isActive ? "Active" : "Deactivated"} /></td>
                    <td className="tw:text-right">
                      <Button variant={c.isActive ? "outlineDanger" : "outlineSuccess"} onClick={() => toggle(c)}>
                        {c.isActive ? "Deactivate" : "Activate"}
                      </Button>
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
