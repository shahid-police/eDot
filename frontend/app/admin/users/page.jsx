"use client";

import { useEffect, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import Card from "@/components/admin/ui/Card";
import FormField, { TextInput, SelectInput } from "@/components/admin/ui/FormField";
import { PrimaryButton, SecondaryButton } from "@/components/admin/ui/Button";
import Button from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";
import DataTable from "@/components/admin/ui/DataTable";
import Pagination from "@/components/admin/ui/Pagination";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { LoadingState, ErrorState, EmptyState } from "@/components/admin/ui/States";

const PAGE_SIZE = 25;
const EMPTY_FORM = { email: "", firstName: "", lastName: "", password: "", roleIds: [] };

export default function AdminUsersPage() {
  const [roles, setRoles] = useState(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminRequest("/roles").then(setRoles).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    let active = true;
    adminRequest("/users", { query: { search: query, page, pageSize: PAGE_SIZE } })
      .then((data) => active && setResult(data))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [query, page, reload]);

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }

  function toggleRole(roleId) {
    setForm((f) => ({
      ...f,
      roleIds: f.roleIds.includes(roleId) ? f.roleIds.filter((id) => id !== roleId) : [...f.roleIds, roleId],
    }));
  }

  async function createAdmin(event) {
    event.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      await adminRequest("/users", {
        method: "POST",
        body: {
          email: form.email.trim(),
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          password: form.password,
          roleIds: form.roleIds,
        },
      });
      setShowForm(false);
      setForm(EMPTY_FORM);
      setReload((n) => n + 1);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function setActive(admin, isActive) {
    setError("");
    try {
      await adminRequest(`/users/${admin.id}/active`, { method: "PUT", body: { isActive } });
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  async function assignRole(admin, roleId) {
    setError("");
    try {
      await adminRequest(`/users/${admin.id}/roles/${roleId}`, { method: "POST" });
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  async function removeRole(admin, roleId) {
    setError("");
    try {
      await adminRequest(`/users/${admin.id}/roles/${roleId}`, { method: "DELETE" });
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE)) : 1;

  return (
    <div>
      <PageHeader
        title="Admin Users"
        actions={<PrimaryButton onClick={() => setShowForm((v) => !v)}>{showForm ? "Cancel" : "New admin"}</PrimaryButton>}
      />

      {showForm && (
        <Card className="tw:mb-4">
          <form onSubmit={createAdmin} className="tw:flex tw:flex-col tw:gap-3">
            {formError && <Alert tone="danger">{formError}</Alert>}
            <div className="tw:grid tw:grid-cols-2 tw:gap-3 tw:md:grid-cols-4">
              <FormField label="Email">
                <TextInput type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required maxLength={254} />
              </FormField>
              <FormField label="First name">
                <TextInput value={form.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} required maxLength={100} />
              </FormField>
              <FormField label="Last name">
                <TextInput value={form.lastName} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} required maxLength={100} />
              </FormField>
              <FormField label="Temporary password">
                <TextInput type="text" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} required minLength={12} />
              </FormField>
            </div>
            <FormField label="Roles">
              <div className="tw:flex tw:flex-wrap tw:gap-3">
                {roles?.map((r) => (
                  <label key={r.id} className="tw:flex tw:items-center tw:gap-2 tw:text-sm tw:text-text-primary">
                    <input
                      type="checkbox"
                      className="tw:h-4 tw:w-4 tw:accent-gold"
                      checked={form.roleIds.includes(r.id)}
                      onChange={() => toggleRole(r.id)}
                    />
                    {r.name}
                  </label>
                ))}
              </div>
            </FormField>
            <PrimaryButton type="submit" disabled={busy} className="tw:w-fit">{busy ? "Saving..." : "Create admin"}</PrimaryButton>
          </form>
        </Card>
      )}

      <form onSubmit={applySearch} className="tw:mb-3 tw:flex tw:flex-wrap tw:items-center tw:gap-2">
        <TextInput className="tw:max-w-xs" placeholder="Name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        <SecondaryButton type="submit">Search</SecondaryButton>
      </form>

      {error && <ErrorState message={error} />}
      {!result && !error && <LoadingState />}

      {result && (
        <>
          {result.items.length === 0 ? (
            <EmptyState message="No admins match." />
          ) : (
            <DataTable>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Roles</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {result.items.map((admin) => (
                  <tr key={admin.id}>
                    <td>{admin.firstName} {admin.lastName}</td>
                    <td>{admin.email}</td>
                    <td>
                      <div className="tw:flex tw:flex-wrap tw:gap-1">
                        {admin.roles.map((r) => (
                          <span key={r.id} className="tw:inline-flex tw:items-center tw:gap-1 tw:rounded-full tw:bg-chocolate tw:px-2 tw:py-0.5 tw:text-xs tw:text-admin-white">
                            {r.name}
                            <button
                              type="button"
                              aria-label={`Remove ${r.name}`}
                              onClick={() => removeRole(admin, r.id)}
                              className="tw:cursor-pointer tw:text-admin-white/70 tw:hover:text-admin-white"
                            >
                              &times;
                            </button>
                          </span>
                        ))}
                      </div>
                      <SelectInput
                        className="tw:mt-1 tw:w-auto"
                        value=""
                        onChange={(e) => e.target.value && assignRole(admin, Number(e.target.value))}
                      >
                        <option value="">+ Assign role...</option>
                        {roles?.filter((r) => !admin.roles.some((ar) => ar.id === r.id)).map((r) => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </SelectInput>
                    </td>
                    <td><StatusBadge status={admin.isActive ? "Active" : "Inactive"} /></td>
                    <td>{formatDateTime(admin.createdAt)}</td>
                    <td className="tw:text-right">
                      {admin.isActive ? (
                        <Button variant="secondary" onClick={() => setActive(admin, false)}>Deactivate</Button>
                      ) : (
                        <Button variant="secondary" onClick={() => setActive(admin, true)}>Activate</Button>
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
