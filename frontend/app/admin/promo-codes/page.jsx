"use client";

import { useSearchParams } from "next/navigation";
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
const STATUSES = ["Active", "Inactive"];

function emptyForm(promoterId) {
  return {
    promoterId: promoterId ? String(promoterId) : "",
    grantsCustomerDiscount: false,
    customerDiscountPercentage: "",
    grantsCommission: true,
    commissionPercentageOverride: "",
    minimumOrderAmount: "",
    maximumDiscountAmount: "",
    maximumTotalUses: "",
    maximumUsesPerCustomer: "",
    startDate: new Date().toISOString().slice(0, 10),
    expiryDate: "",
    productIds: [],
    categoryIds: [],
  };
}

function toNumberOrNull(value) {
  return value === "" || value === null || value === undefined ? null : Number(value);
}

export default function AdminPromoCodesPage() {
  const searchParams = useSearchParams();
  const initialPromoterId = searchParams.get("promoterId");

  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const [promoters, setPromoters] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm(initialPromoterId));
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminRequest("/promoters", { query: { pageSize: 200 } }).then((d) => setPromoters(d.items)).catch(() => {});
    adminRequest("/categories").then(setCategories).catch(() => {});
    adminRequest("/products", { query: { pageSize: 200 } }).then((d) => setProducts(d.items)).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    adminRequest("/promo-codes", { query: { search: query, status, promoterId: initialPromoterId, page, pageSize: PAGE_SIZE } })
      .then((data) => active && setResult(data))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, status, page, reload, initialPromoterId]);

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm(initialPromoterId));
    setFormError("");
    setShowForm(true);
  }

  function startEdit(c) {
    setEditingId(c.id);
    setForm({
      promoterId: String(c.promoterId),
      grantsCustomerDiscount: c.grantsCustomerDiscount,
      customerDiscountPercentage: String(c.customerDiscountPercentage),
      grantsCommission: c.grantsCommission,
      commissionPercentageOverride: c.commissionPercentageOverride == null ? "" : String(c.commissionPercentageOverride),
      minimumOrderAmount: c.minimumOrderAmount == null ? "" : String(c.minimumOrderAmount),
      maximumDiscountAmount: c.maximumDiscountAmount == null ? "" : String(c.maximumDiscountAmount),
      maximumTotalUses: c.maximumTotalUses == null ? "" : String(c.maximumTotalUses),
      maximumUsesPerCustomer: c.maximumUsesPerCustomer == null ? "" : String(c.maximumUsesPerCustomer),
      startDate: c.startDate.slice(0, 10),
      expiryDate: c.expiryDate ? c.expiryDate.slice(0, 10) : "",
      productIds: c.productIds.map(String),
      categoryIds: c.categoryIds.map(String),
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
        promoterId: Number(form.promoterId),
        grantsCustomerDiscount: form.grantsCustomerDiscount,
        customerDiscountPercentage: toNumberOrNull(form.customerDiscountPercentage) ?? 0,
        grantsCommission: form.grantsCommission,
        commissionPercentageOverride: toNumberOrNull(form.commissionPercentageOverride),
        minimumOrderAmount: toNumberOrNull(form.minimumOrderAmount),
        maximumDiscountAmount: toNumberOrNull(form.maximumDiscountAmount),
        maximumTotalUses: toNumberOrNull(form.maximumTotalUses),
        maximumUsesPerCustomer: toNumberOrNull(form.maximumUsesPerCustomer),
        startDate: new Date(form.startDate).toISOString(),
        expiryDate: form.expiryDate ? new Date(form.expiryDate).toISOString() : null,
        productIds: form.productIds.map(Number),
        categoryIds: form.categoryIds.map(Number),
      };
      if (editingId) {
        await adminRequest(`/promo-codes/${editingId}`, { method: "PUT", body: payload });
      } else {
        await adminRequest("/promo-codes", { method: "POST", body: payload });
      }
      setShowForm(false);
      setReload((n) => n + 1);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(code, newStatus) {
    setError("");
    try {
      await adminRequest(`/promo-codes/${code.id}/status`, { method: "PUT", body: { status: newStatus } });
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  async function regenerate(code) {
    setError("");
    try {
      await adminRequest(`/promo-codes/${code.id}/regenerate`, { method: "POST" });
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  function toggleMulti(field, value) {
    setForm((f) => {
      const set = new Set(f[field]);
      if (set.has(value)) set.delete(value); else set.add(value);
      return { ...f, [field]: Array.from(set) };
    });
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE)) : 1;
  const multiSelectClasses =
    "tw:w-full tw:rounded-md tw:border tw:border-admin-border tw:bg-admin-white tw:p-1 tw:text-sm tw:text-text-primary tw:focus:outline-none tw:focus:ring-2 tw:focus:ring-gold/50";

  return (
    <div>
      <PageHeader
        title={`Promo Codes${initialPromoterId ? " - filtered by promoter" : ""}`}
        actions={<PrimaryButton onClick={startCreate}>Create promo code</PrimaryButton>}
      />

      {showForm && (
        <Card title={editingId ? "Edit promo code" : "Create promo code"} className="tw:mb-4">
          <form onSubmit={submit} className="tw:flex tw:flex-col tw:gap-3">
            {formError && <Alert tone="danger">{formError}</Alert>}

            <div className="tw:grid tw:grid-cols-1 tw:gap-3 tw:md:grid-cols-3">
              <FormField label="Promoter">
                <SelectInput value={form.promoterId} onChange={(e) => setForm((f) => ({ ...f, promoterId: e.target.value }))} required>
                  <option value="">Choose...</option>
                  {promoters.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </SelectInput>
              </FormField>
              <FormField label="Start date">
                <TextInput type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} required />
              </FormField>
              <FormField label="Expiry date (optional)">
                <TextInput type="date" value={form.expiryDate} onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))} />
              </FormField>
            </div>

            <div className="tw:grid tw:grid-cols-2 tw:gap-3 tw:md:grid-cols-4 tw:md:items-end">
              <label className="tw:flex tw:items-center tw:gap-2 tw:pb-1.5 tw:text-sm tw:text-text-primary">
                <input
                  type="checkbox"
                  className="tw:h-4 tw:w-4 tw:accent-gold"
                  checked={form.grantsCustomerDiscount}
                  onChange={(e) => setForm((f) => ({ ...f, grantsCustomerDiscount: e.target.checked }))}
                />
                Customer discount
              </label>
              <FormField label="Discount %">
                <TextInput
                  type="number" min="0" max="100" step="0.01"
                  value={form.customerDiscountPercentage}
                  onChange={(e) => setForm((f) => ({ ...f, customerDiscountPercentage: e.target.value }))}
                  disabled={!form.grantsCustomerDiscount}
                />
              </FormField>
              <label className="tw:flex tw:items-center tw:gap-2 tw:pb-1.5 tw:text-sm tw:text-text-primary">
                <input
                  type="checkbox"
                  className="tw:h-4 tw:w-4 tw:accent-gold"
                  checked={form.grantsCommission}
                  onChange={(e) => setForm((f) => ({ ...f, grantsCommission: e.target.checked }))}
                />
                Commission
              </label>
              <FormField label="Commission % override (optional)">
                <TextInput
                  type="number" min="0" max="100" step="0.01"
                  value={form.commissionPercentageOverride}
                  onChange={(e) => setForm((f) => ({ ...f, commissionPercentageOverride: e.target.value }))}
                  disabled={!form.grantsCommission}
                  placeholder="Uses promoter's rate"
                />
              </FormField>
            </div>

            <div className="tw:grid tw:grid-cols-2 tw:gap-3 tw:md:grid-cols-4">
              <FormField label="Minimum order (optional)">
                <TextInput type="number" min="0" step="0.01" value={form.minimumOrderAmount} onChange={(e) => setForm((f) => ({ ...f, minimumOrderAmount: e.target.value }))} />
              </FormField>
              <FormField label="Max discount amount (optional)">
                <TextInput type="number" min="0" step="0.01" value={form.maximumDiscountAmount} onChange={(e) => setForm((f) => ({ ...f, maximumDiscountAmount: e.target.value }))} />
              </FormField>
              <FormField label="Max total uses (optional)">
                <TextInput type="number" min="1" value={form.maximumTotalUses} onChange={(e) => setForm((f) => ({ ...f, maximumTotalUses: e.target.value }))} placeholder="Unlimited" />
              </FormField>
              <FormField label="Max uses per customer (optional)">
                <TextInput type="number" min="1" value={form.maximumUsesPerCustomer} onChange={(e) => setForm((f) => ({ ...f, maximumUsesPerCustomer: e.target.value }))} placeholder="Unlimited" />
              </FormField>
            </div>

            <div className="tw:grid tw:grid-cols-1 tw:gap-3 tw:md:grid-cols-2">
              <FormField label="Restrict to products (optional, blank = all)">
                <select multiple className={`${multiSelectClasses} tw:h-32`} value={form.productIds} onChange={() => {}}>
                  {products.map((p) => (
                    <option
                      key={p.id}
                      value={p.id}
                      onClick={() => toggleMulti("productIds", String(p.id))}
                      className={form.productIds.includes(String(p.id)) ? "tw:font-bold" : "tw:font-normal"}
                    >
                      {p.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Restrict to categories (optional, blank = all)">
                <select multiple className={`${multiSelectClasses} tw:h-32`} value={form.categoryIds} onChange={() => {}}>
                  {categories.map((c) => (
                    <option
                      key={c.id}
                      value={c.id}
                      onClick={() => toggleMulti("categoryIds", String(c.id))}
                      className={form.categoryIds.includes(String(c.id)) ? "tw:font-bold" : "tw:font-normal"}
                    >
                      {c.name}
                    </option>
                  ))}
                </select>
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
          <TextInput className="tw:max-w-xs" placeholder="Code or promoter name" value={search} onChange={(e) => setSearch(e.target.value)} />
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
            <EmptyState message="No promo codes match." />
          ) : (
            <DataTable>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Promoter</th>
                  <th>Discount</th>
                  <th>Commission</th>
                  <th className="tw:text-right">Uses</th>
                  <th>Start</th>
                  <th>Expiry</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {result.items.map((c) => (
                  <tr key={c.id}>
                    <td className="tw:font-mono">{c.code}</td>
                    <td>{c.promoterName}</td>
                    <td>{c.grantsCustomerDiscount ? `${c.customerDiscountPercentage}%` : "-"}</td>
                    <td>{c.grantsCommission ? (c.commissionPercentageOverride != null ? `${c.commissionPercentageOverride}% (override)` : "promoter rate") : "-"}</td>
                    <td className="tw:text-right">{c.usedCount}{c.maximumTotalUses != null ? ` / ${c.maximumTotalUses}` : ""}</td>
                    <td>{formatDateTime(c.startDate)}</td>
                    <td>{c.expiryDate ? formatDateTime(c.expiryDate) : "Never"}</td>
                    <td><StatusBadge status={c.effectiveStatus} /></td>
                    <td className="tw:text-right">
                      <div className="tw:flex tw:flex-wrap tw:justify-end tw:gap-1">
                        <Button variant="secondary" onClick={() => startEdit(c)}>Edit</Button>
                        <Button variant="secondary" onClick={() => regenerate(c)}>Regenerate</Button>
                        <Button variant="secondary" onClick={() => changeStatus(c, c.status === "Active" ? "Inactive" : "Active")}>
                          {c.status === "Active" ? "Deactivate" : "Activate"}
                        </Button>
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
