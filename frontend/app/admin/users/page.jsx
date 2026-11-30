"use client";

import { useEffect, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";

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
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h1 className="h4 mb-0">Admin Users</h1>
        <button type="button" className="btn btn-dark btn-sm" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "New admin"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={createAdmin} className="border rounded p-3 mb-4">
          {formError && <div className="alert alert-danger py-2">{formError}</div>}
          <div className="row g-2 mb-2">
            <div className="col-md-4">
              <label className="form-label small">Email</label>
              <input type="email" className="form-control form-control-sm" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required maxLength={254} />
            </div>
            <div className="col-md-3">
              <label className="form-label small">First name</label>
              <input className="form-control form-control-sm" value={form.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} required maxLength={100} />
            </div>
            <div className="col-md-3">
              <label className="form-label small">Last name</label>
              <input className="form-control form-control-sm" value={form.lastName} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} required maxLength={100} />
            </div>
            <div className="col-md-2">
              <label className="form-label small">Temporary password</label>
              <input type="text" className="form-control form-control-sm" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} required minLength={12} />
            </div>
          </div>
          <div className="mb-2">
            <label className="form-label small d-block">Roles</label>
            <div className="d-flex flex-wrap gap-3">
              {roles?.map((r) => (
                <div className="form-check" key={r.id}>
                  <input
                    type="checkbox"
                    className="form-check-input"
                    id={`new-role-${r.id}`}
                    checked={form.roleIds.includes(r.id)}
                    onChange={() => toggleRole(r.id)}
                  />
                  <label className="form-check-label small" htmlFor={`new-role-${r.id}`}>{r.name}</label>
                </div>
              ))}
            </div>
          </div>
          <button type="submit" className="btn btn-dark btn-sm" disabled={busy}>{busy ? "Saving..." : "Create admin"}</button>
        </form>
      )}

      <form onSubmit={applySearch} className="d-flex gap-2 mb-3">
        <input className="form-control form-control-sm" placeholder="Name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button className="btn btn-outline-dark btn-sm" type="submit">Search</button>
      </form>

      {error && <div className="alert alert-danger">{error}</div>}
      {!result && !error && <p>Loading...</p>}

      {result && (
        <>
          <div className="table-responsive">
            <table className="table table-sm align-middle">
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
                      <div className="d-flex flex-wrap gap-1">
                        {admin.roles.map((r) => (
                          <span key={r.id} className="badge bg-dark d-flex align-items-center gap-1">
                            {r.name}
                            <button
                              type="button"
                              className="btn-close btn-close-white"
                              style={{ fontSize: 8 }}
                              aria-label={`Remove ${r.name}`}
                              onClick={() => removeRole(admin, r.id)}
                            />
                          </span>
                        ))}
                      </div>
                      <select
                        className="form-select form-select-sm mt-1"
                        value=""
                        onChange={(e) => e.target.value && assignRole(admin, Number(e.target.value))}
                      >
                        <option value="">+ Assign role...</option>
                        {roles?.filter((r) => !admin.roles.some((ar) => ar.id === r.id)).map((r) => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                    </td>
                    <td>{admin.isActive ? <span className="badge bg-success">Active</span> : <span className="badge bg-secondary">Inactive</span>}</td>
                    <td>{formatDateTime(admin.createdAt)}</td>
                    <td className="text-end">
                      {admin.isActive ? (
                        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setActive(admin, false)}>Deactivate</button>
                      ) : (
                        <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => setActive(admin, true)}>Activate</button>
                      )}
                    </td>
                  </tr>
                ))}
                {result.items.length === 0 && <tr><td colSpan={6} className="text-muted">No admins match.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="d-flex align-items-center gap-2">
            <button className="btn btn-outline-dark btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="small">Page {page} of {totalPages}</span>
            <button className="btn btn-outline-dark btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}
    </div>
  );
}
