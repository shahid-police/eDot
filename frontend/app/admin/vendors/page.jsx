"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import Card from "@/components/admin/ui/Card";
import { TextInput, SelectInput } from "@/components/admin/ui/FormField";
import { PrimaryButton, SecondaryButton } from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";
import DataTable from "@/components/admin/ui/DataTable";
import Pagination from "@/components/admin/ui/Pagination";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { LoadingState, ErrorState, EmptyState } from "@/components/admin/ui/States";

const PAGE_SIZE = 25;
const STATUSES = ["Active", "Suspended", "Deactivated"];

export default function AdminVendorsPage() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  function load() {
    adminRequest("/vendors", { query: { status, search: query, page, pageSize: PAGE_SIZE } })
      .then(setResult)
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, query, page]);

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE)) : 1;

  return (
    <div>
      <PageHeader title="Vendors" actions={<PrimaryButton onClick={() => setShowCreate(true)}>Create vendor</PrimaryButton>} />

      {showCreate && (
        <CreateVendorForm onClose={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); load(); }} />
      )}

      <div className="tw:mb-3 tw:flex tw:flex-wrap tw:items-center tw:gap-2">
        <SelectInput className="tw:w-auto" value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </SelectInput>
        <form onSubmit={applySearch} className="tw:flex tw:gap-2">
          <TextInput className="tw:max-w-xs" placeholder="Shop name, email or code" value={search} onChange={(e) => setSearch(e.target.value)} />
          <SecondaryButton type="submit">Search</SecondaryButton>
        </form>
      </div>

      {error && <ErrorState message={error} />}
      {!result && !error && <LoadingState />}

      {result && (
        <>
          {result.items.length === 0 ? (
            <EmptyState message="No vendors yet." />
          ) : (
            <DataTable>
              <thead>
                <tr>
                  <th>Shop</th>
                  <th>Code</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Submissions</th>
                  <th>Pending</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((v) => (
                  <tr key={v.id}>
                    <td><Link href={`/admin/vendors/${v.id}`} className="tw:font-medium tw:text-chocolate tw:hover:underline">{v.shopName}</Link></td>
                    <td>{v.vendorCode}</td>
                    <td>{v.email}</td>
                    <td><StatusBadge status={v.status} /></td>
                    <td>{v.submissionCount}</td>
                    <td>{v.pendingSubmissionCount}</td>
                    <td>{formatDateTime(v.createdAt)}</td>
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

function CreateVendorForm({ onClose, onCreated }) {
  const [form, setForm] = useState({ email: "", shopName: "", contactPerson: "", phone: "", address: "", city: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await adminRequest("/vendors", { method: "POST", body: form });
      setResult(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <Alert tone="success" className="tw:mb-3">
        <p className="tw:mb-2">Vendor <strong>{result.vendor.shopName}</strong> ({result.vendor.vendorCode}) created.</p>
        <p className="tw:mb-2">
          Temporary password (communicate this to the vendor securely - it will not be shown again):
          {" "}<code>{result.temporaryPassword}</code>
        </p>
        <PrimaryButton onClick={onCreated}>Done</PrimaryButton>
      </Alert>
    );
  }

  return (
    <Card className="tw:mb-3 tw:max-w-md">
      <form onSubmit={submit} className="tw:flex tw:flex-col tw:gap-2">
        <div className="tw:flex tw:items-center tw:justify-between">
          <strong className="tw:text-sm tw:text-text-primary">Create vendor</strong>
          <button type="button" aria-label="Close" onClick={onClose} className="tw:cursor-pointer tw:text-text-secondary tw:hover:text-text-primary">&times;</button>
        </div>
        <TextInput placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <TextInput placeholder="Shop name" value={form.shopName} onChange={(e) => setForm({ ...form, shopName: e.target.value })} required />
        <TextInput placeholder="Contact person" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} required />
        <TextInput placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
        <TextInput placeholder="Address (optional)" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        <TextInput placeholder="City (optional)" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        {error && <Alert tone="danger">{error}</Alert>}
        <PrimaryButton type="submit" disabled={busy}>{busy ? "Creating..." : "Create vendor"}</PrimaryButton>
      </form>
    </Card>
  );
}
