"use client";

import { useEffect, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import DataTable from "@/components/admin/ui/DataTable";
import Pagination from "@/components/admin/ui/Pagination";
import { LoadingState, ErrorState, EmptyState } from "@/components/admin/ui/States";

const PAGE_SIZE = 50;

export default function AdminAuditPage() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    adminRequest("/audit-logs", { query: { page, pageSize: PAGE_SIZE } })
      .then((data) => active && setResult(data))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [page]);

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE)) : 1;

  return (
    <div>
      <PageHeader title="Audit log" description="Every change made by an admin, most recent first." />

      {error && <ErrorState message={error} />}
      {!result && !error && <LoadingState />}

      {result && (
        <>
          {result.items.length === 0 ? (
            <EmptyState message="No audit entries yet." />
          ) : (
            <DataTable>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Admin</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Summary</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((entry) => (
                  <tr key={entry.id}>
                    <td>{formatDateTime(entry.createdAt)}</td>
                    <td>{entry.adminEmail}</td>
                    <td>{entry.action}</td>
                    <td>{entry.entityType}{entry.entityId ? ` #${entry.entityId}` : ""}</td>
                    <td className="tw:text-text-secondary">{entry.summary}</td>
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
