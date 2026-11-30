"use client";

import { useEffect, useMemo, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";

export default function AdminRolesPage() {
  const [roles, setRoles] = useState(null);
  const [permissions, setPermissions] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const [selectedRoleId, setSelectedRoleId] = useState(null);
  const [checkedKeys, setCheckedKeys] = useState(new Set());
  const [permError, setPermError] = useState("");
  const [permBusy, setPermBusy] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([adminRequest("/roles"), adminRequest("/permissions")])
      .then(([rolesData, permissionsData]) => {
        if (!active) return;
        setRoles(rolesData);
        setPermissions(permissionsData);
      })
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [reload]);

  const selectedRole = roles?.find((r) => r.id === selectedRoleId) ?? null;

  useEffect(() => {
    if (selectedRole) {
      setCheckedKeys(new Set(selectedRole.permissionKeys));
      setPermError("");
    }
  }, [selectedRole]);

  const permissionsByModule = useMemo(() => {
    if (!permissions) return [];
    const groups = new Map();
    for (const p of permissions) {
      if (!groups.has(p.module)) groups.set(p.module, []);
      groups.get(p.module).push(p);
    }
    return Array.from(groups.entries());
  }, [permissions]);

  function toggleKey(key) {
    setCheckedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  }

  async function savePermissions() {
    if (!selectedRole) return;
    setPermBusy(true);
    setPermError("");
    try {
      await adminRequest(`/roles/${selectedRole.id}/permissions`, {
        method: "PUT",
        body: { permissionKeys: Array.from(checkedKeys) },
      });
      setReload((n) => n + 1);
    } catch (err) {
      setPermError(err.message);
    } finally {
      setPermBusy(false);
    }
  }

  async function createRole(event) {
    event.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      await adminRequest("/roles", {
        method: "POST",
        body: { name: form.name.trim(), description: form.description.trim() || null },
      });
      setShowForm(false);
      setForm({ name: "", description: "" });
      setReload((n) => n + 1);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteRole(role) {
    if (!window.confirm(`Delete the role "${role.name}"? This cannot be undone.`)) return;
    setError("");
    try {
      await adminRequest(`/roles/${role.id}`, { method: "DELETE" });
      if (selectedRoleId === role.id) setSelectedRoleId(null);
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h1 className="h4 mb-0">Roles &amp; Permissions</h1>
        <button type="button" className="btn btn-dark btn-sm" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "New role"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={createRole} className="border rounded p-3 mb-4">
          <div className="row g-2 mb-2">
            <div className="col-md-4">
              <label className="form-label small">Name</label>
              <input className="form-control form-control-sm" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required maxLength={50} />
            </div>
            <div className="col-md-8">
              <label className="form-label small">Description (optional)</label>
              <input className="form-control form-control-sm" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} maxLength={300} />
            </div>
          </div>
          {formError && <div className="alert alert-danger py-2">{formError}</div>}
          <button type="submit" className="btn btn-dark btn-sm" disabled={busy}>{busy ? "Saving..." : "Create role"}</button>
        </form>
      )}

      {error && <div className="alert alert-danger">{error}</div>}
      {!roles && !error && <p>Loading...</p>}

      {roles && (
        <div className="row g-3">
          <div className="col-md-4">
            <div className="table-responsive">
              <table className="table table-sm align-middle">
                <thead>
                  <tr>
                    <th>Role</th>
                    <th className="text-end">Admins</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {roles.map((r) => (
                    <tr key={r.id} className={r.id === selectedRoleId ? "table-active" : ""} style={{ cursor: "pointer" }} onClick={() => setSelectedRoleId(r.id)}>
                      <td>
                        {r.name}
                        {r.isSystemRole && <span className="badge bg-secondary ms-2">built-in</span>}
                        {r.description && <div className="text-muted small">{r.description}</div>}
                      </td>
                      <td className="text-end">{r.adminUserCount}</td>
                      <td className="text-end">
                        {!r.isSystemRole && (
                          <button type="button" className="btn btn-outline-danger btn-sm" onClick={(e) => { e.stopPropagation(); deleteRole(r); }}>
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="col-md-8">
            {!selectedRole && <p className="text-muted">Select a role to view or edit its permissions.</p>}
            {selectedRole && (
              <div className="border rounded p-3">
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <h2 className="h6 mb-0">Permissions for {selectedRole.name}</h2>
                  <small className="text-muted">Created {formatDateTime(selectedRole.createdAt)}</small>
                </div>
                {permError && <div className="alert alert-danger py-2">{permError}</div>}
                <div className="row g-3 mb-3">
                  {permissionsByModule.map(([module, keys]) => (
                    <div key={module} className="col-md-6">
                      <div className="fw-semibold small mb-1">{module}</div>
                      {keys.map((p) => (
                        <div className="form-check" key={p.permissionKey}>
                          <input
                            type="checkbox"
                            className="form-check-input"
                            id={`perm-${p.permissionKey}`}
                            checked={checkedKeys.has(p.permissionKey)}
                            onChange={() => toggleKey(p.permissionKey)}
                          />
                          <label className="form-check-label small" htmlFor={`perm-${p.permissionKey}`}>
                            {p.displayName}
                          </label>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
                <button type="button" className="btn btn-dark btn-sm" onClick={savePermissions} disabled={permBusy}>
                  {permBusy ? "Saving..." : "Save permissions"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
