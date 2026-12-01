"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import Card from "@/components/admin/ui/Card";
import FormField, { TextInput, SelectInput } from "@/components/admin/ui/FormField";
import Button, { PrimaryButton, SecondaryButton } from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";
import DataTable from "@/components/admin/ui/DataTable";
import Pagination from "@/components/admin/ui/Pagination";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { LoadingState, ErrorState, EmptyState } from "@/components/admin/ui/States";

const PAGE_SIZE = 25;
const PROMOTER_TYPES = ["Individual", "SocialMediaInfluencer", "Affiliate", "Other"];
const STATUSES = ["Active", "Inactive", "Suspended"];

const EMPTY_FORM = {
  name: "",
  whatsAppNumber: "+92",
  email: "",
  address: "",
  promoterType: "Individual",
  commissionPercentage: "",
  notes: "",
};

export default function AdminPromotersPage() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    adminRequest("/promoters", { query: { search: query, status, page, pageSize: PAGE_SIZE } })
      .then((data) => active && setResult(data))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [query, status, page, reload]);

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }

  function startCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setShowForm(true);
  }

  function startEdit(p) {
    setEditingId(p.id);
    setForm({
      name: p.name,
      whatsAppNumber: p.whatsAppNumber,
      email: p.email ?? "",
      address: p.address ?? "",
      promoterType: p.promoterType,
      commissionPercentage: String(p.commissionPercentage),
      notes: p.notes ?? "",
    });
    setFormError("");
    setShowForm(true);
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      const payload = {
        name: form.name.trim(),
        whatsAppNumber: form.whatsAppNumber.trim(),
        email: form.email.trim() || null,
        address: form.address.trim() || null,
        promoterType: form.promoterType,
        commissionPercentage: Number(form.commissionPercentage),
        notes: form.notes.trim() || null,
      };
      if (editingId) {
        await adminRequest(`/promoters/${editingId}`, { method: "PUT", body: payload });
      } else {
        await adminRequest("/promoters", { method: "POST", body: payload });
      }
      setShowForm(false);
      setReload((n) => n + 1);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(promoter, newStatus) {
    setError("");
    try {
      await adminRequest(`/promoters/${promoter.id}/status`, { method: "PUT", body: { status: newStatus } });
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE)) : 1;

  return (
    <div>
      <PageHeader title="Promoters" actions={<PrimaryButton onClick={startCreate}>Register promoter</PrimaryButton>} />

      {showForm && (
        <Card title={editingId ? "Edit promoter" : "Register promoter"} className="tw:mb-4">
          <form onSubmit={submit} className="tw:flex tw:flex-col tw:gap-3">
            {formError && <Alert tone="danger">{formError}</Alert>}
            <div className="tw:grid tw:grid-cols-2 tw:gap-3 tw:md:grid-cols-4">
              <FormField label="Name">
                <TextInput value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required maxLength={200} />
              </FormField>
              <FormField label="WhatsApp number">
                <TextInput value={form.whatsAppNumber} onChange={(e) => setForm((f) => ({ ...f, whatsAppNumber: e.target.value }))} required maxLength={32} />
              </FormField>
              <FormField label="Email (optional)">
                <TextInput type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} maxLength={254} />
              </FormField>
              <FormField label="Commission %">
                <TextInput type="number" min="0" max="100" step="0.01" value={form.commissionPercentage} onChange={(e) => setForm((f) => ({ ...f, commissionPercentage: e.target.value }))} required />
              </FormField>
            </div>
            <div className="tw:grid tw:grid-cols-1 tw:gap-3 tw:md:grid-cols-3">
              <FormField label="Address (optional)">
                <TextInput value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} maxLength={500} />
              </FormField>
              <FormField label="Promoter type">
                <SelectInput value={form.promoterType} onChange={(e) => setForm((f) => ({ ...f, promoterType: e.target.value }))}>
                  {PROMOTER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </SelectInput>
              </FormField>
              <FormField label="Notes (optional)">
                <TextInput value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} maxLength={1000} />
              </FormField>
            </div>
            <div className="tw:flex tw:gap-2">
              <PrimaryButton type="submit" disabled={busy}>{busy ? "Saving..." : "Save"}</PrimaryButton>
              <SecondaryButton type="button" onClick={() => setShowForm(false)}>Cancel</SecondaryButton>
            </div>
          </form>
        </Card>
      )}

      <div className="tw:mb-3 tw:flex tw:flex-wrap tw:items-center tw:gap-2">
        <form onSubmit={applySearch} className="tw:flex tw:gap-2">
          <TextInput className="tw:max-w-xs" placeholder="Name, number, or email" value={search} onChange={(e) => setSearch(e.target.value)} />
          <SecondaryButton type="submit">Search</SecondaryButton>
        </form>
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
            <EmptyState message="No promoters match." />
          ) : (
            <DataTable>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>WhatsApp</th>
                  <th>Type</th>
                  <th className="tw:text-right">Commission</th>
                  <th>Status</th>
                  <th className="tw:text-right">Codes</th>
                  <th>Registered</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {result.items.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{p.whatsAppNumber}</td>
                    <td>{p.promoterType}</td>
                    <td className="tw:text-right">{p.commissionPercentage}%</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td className="tw:text-right">
                      <Link href={`/admin/promo-codes?promoterId=${p.id}`} className="tw:text-chocolate tw:hover:underline">{p.promoCodeCount}</Link>
                    </td>
                    <td>{formatDateTime(p.createdAt)}</td>
                    <td className="tw:text-right">
                      <div className="tw:flex tw:flex-wrap tw:justify-end tw:gap-1">
                        <Button variant="secondary" onClick={() => startEdit(p)}>Edit</Button>
                        {STATUSES.filter((s) => s !== p.status).map((s) => (
                          <Button key={s} variant="secondary" onClick={() => changeStatus(p, s)}>{s}</Button>
                        ))}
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
