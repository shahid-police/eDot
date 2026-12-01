"use client";

import { useEffect, useMemo, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import Card from "@/components/admin/ui/Card";
import FormField, { TextInput } from "@/components/admin/ui/FormField";
import Button, { PrimaryButton } from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";
import DataTable from "@/components/admin/ui/DataTable";
import { LoadingState, ErrorState } from "@/components/admin/ui/States";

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
      <PageHeader
        title="Roles & Permissions"
        actions={<PrimaryButton onClick={() => setShowForm((v) => !v)}>{showForm ? "Cancel" : "New role"}</PrimaryButton>}
      />

      {showForm && (
        <Card className="tw:mb-4">
          <form onSubmit={createRole} className="tw:flex tw:flex-col tw:gap-3">
            <div className="tw:grid tw:grid-cols-1 tw:gap-3 tw:md:grid-cols-3">
              <FormField label="Name" className="tw:md:col-span-1">
                <TextInput value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required maxLength={50} />
              </FormField>
              <FormField label="Description (optional)" className="tw:md:col-span-2">
                <TextInput value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} maxLength={300} />
              </FormField>
            </div>
            {formError && <Alert tone="danger">{formError}</Alert>}
            <PrimaryButton type="submit" disabled={busy} className="tw:w-fit">{busy ? "Saving..." : "Create role"}</PrimaryButton>
          </form>
        </Card>
      )}

      {error && <ErrorState message={error} />}
      {!roles && !error && <LoadingState />}

      {roles && (
        <div className="tw:grid tw:grid-cols-1 tw:gap-4 tw:md:grid-cols-5">
          <div className="tw:md:col-span-2">
            <DataTable>
              <thead>
                <tr>
                  <th>Role</th>
                  <th className="tw:text-right">Admins</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {roles.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedRoleId(r.id)}
                    className={`tw:cursor-pointer ${r.id === selectedRoleId ? "tw:bg-ivory" : ""}`}
                  >
                    <td>
                      {r.name}
                      {r.isSystemRole && (
                        <span className="tw:ml-2 tw:inline-flex tw:items-center tw:rounded-full tw:bg-text-secondary/10 tw:px-2 tw:py-0.5 tw:text-xs tw:text-text-secondary">built-in</span>
                      )}
                      {r.description && <div className="tw:text-xs tw:text-text-secondary">{r.description}</div>}
                    </td>
                    <td className="tw:text-right">{r.adminUserCount}</td>
                    <td className="tw:text-right">
                      {!r.isSystemRole && (
                        <Button variant="outlineDanger" onClick={(e) => { e.stopPropagation(); deleteRole(r); }}>Delete</Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </div>

          <div className="tw:md:col-span-3">
            {!selectedRole && <p className="tw:text-sm tw:text-text-secondary">Select a role to view or edit its permissions.</p>}
            {selectedRole && (
              <Card>
                <div className="tw:mb-3 tw:flex tw:items-center tw:justify-between">
                  <h2 className="tw:text-sm tw:font-semibold tw:text-text-primary">Permissions for {selectedRole.name}</h2>
                  <span className="tw:text-xs tw:text-text-secondary">Created {formatDateTime(selectedRole.createdAt)}</span>
                </div>
                {permError && <Alert tone="danger" className="tw:mb-3">{permError}</Alert>}
                <div className="tw:mb-4 tw:grid tw:grid-cols-1 tw:gap-4 tw:md:grid-cols-2">
                  {permissionsByModule.map(([module, keys]) => (
                    <div key={module}>
                      <div className="tw:mb-1 tw:text-xs tw:font-semibold tw:uppercase tw:tracking-wide tw:text-text-secondary">{module}</div>
                      {keys.map((p) => (
                        <label key={p.permissionKey} className="tw:flex tw:items-center tw:gap-2 tw:py-0.5 tw:text-sm tw:text-text-primary">
                          <input
                            type="checkbox"
                            className="tw:h-4 tw:w-4 tw:accent-gold"
                            checked={checkedKeys.has(p.permissionKey)}
                            onChange={() => toggleKey(p.permissionKey)}
                          />
                          {p.displayName}
                        </label>
                      ))}
                    </div>
                  ))}
                </div>
                <PrimaryButton onClick={savePermissions} disabled={permBusy}>{permBusy ? "Saving..." : "Save permissions"}</PrimaryButton>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
