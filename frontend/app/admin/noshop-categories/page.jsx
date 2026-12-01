"use client";

import { useEffect, useState } from "react";
import { adminRequest } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import Card from "@/components/admin/ui/Card";
import FormField, { TextInput, Textarea } from "@/components/admin/ui/FormField";
import Button, { PrimaryButton } from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";
import DataTable from "@/components/admin/ui/DataTable";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { LoadingState, ErrorState, EmptyState } from "@/components/admin/ui/States";

const EMPTY_CATEGORY = { name: "", slug: "", description: "", sortOrder: 0, isActive: true };

function slugify(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export default function AdminNoShopCategoriesPage() {
  const [categories, setCategories] = useState(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState(null); // null = creating a new one
  const [form, setForm] = useState(EMPTY_CATEGORY);
  const [slugTouched, setSlugTouched] = useState(false);

  function load() {
    adminRequest("/noshop/categories").then(setCategories).catch((err) => setError(err.message));
  }

  useEffect(load, []);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateName(value) {
    setForm((current) => ({
      ...current,
      name: value,
      slug: slugTouched ? current.slug : slugify(value),
    }));
  }

  function startEdit(category) {
    setEditingId(category.id);
    setSlugTouched(true);
    setFormError("");
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description ?? "",
      sortOrder: category.sortOrder,
      isActive: category.isActive,
    });
  }

  function startCreate() {
    setEditingId(null);
    setSlugTouched(false);
    setFormError("");
    setForm(EMPTY_CATEGORY);
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description || null,
        sortOrder: Number(form.sortOrder) || 0,
        isActive: form.isActive,
      };
      if (editingId === null) {
        await adminRequest("/noshop/categories", { method: "POST", body: payload });
      } else {
        await adminRequest(`/noshop/categories/${editingId}`, { method: "PUT", body: payload });
      }
      startCreate();
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title="No Shop categories" description="Short-form video categories shown on the storefront." />
      <div className="tw:grid tw:grid-cols-1 tw:gap-6 tw:lg:grid-cols-5">
        <div className="tw:lg:col-span-3">
          {error && <ErrorState message={error} />}
          {!categories && !error && <LoadingState />}
          {categories && (
            categories.length === 0 ? (
              <EmptyState message="No categories yet." />
            ) : (
              <DataTable>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Slug</th>
                    <th className="tw:text-right">Videos</th>
                    <th className="tw:text-right">Order</th>
                    <th>Active</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {categories.map((c) => (
                    <tr key={c.id}>
                      <td>{c.name}</td>
                      <td>{c.slug}</td>
                      <td className="tw:text-right">{c.videoCount}</td>
                      <td className="tw:text-right">{c.sortOrder}</td>
                      <td><StatusBadge status={c.isActive ? "Yes" : "No"} /></td>
                      <td className="tw:text-right">
                        <Button variant="secondary" onClick={() => startEdit(c)}>Edit</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )
          )}
        </div>

        <div className="tw:lg:col-span-2">
          <Card
            title={editingId === null ? "New category" : "Edit category"}
            actions={editingId !== null && <Button variant="link" onClick={startCreate}>Cancel edit</Button>}
          >
            <form onSubmit={submit} className="tw:flex tw:flex-col tw:gap-3">
              {formError && <Alert tone="danger">{formError}</Alert>}
              <FormField label="Name">
                <TextInput value={form.name} onChange={(e) => updateName(e.target.value)} required maxLength={200} />
              </FormField>
              <FormField label="Slug">
                <TextInput value={form.slug} onChange={(e) => { setSlugTouched(true); update("slug", e.target.value); }} required maxLength={220} />
              </FormField>
              <FormField label="Description">
                <Textarea rows={2} value={form.description} onChange={(e) => update("description", e.target.value)} maxLength={500} />
              </FormField>
              <div className="tw:grid tw:grid-cols-2 tw:gap-3 tw:items-end">
                <FormField label="Sort order">
                  <TextInput type="number" value={form.sortOrder} onChange={(e) => update("sortOrder", e.target.value)} />
                </FormField>
                <label className="tw:flex tw:items-center tw:gap-2 tw:pb-1.5 tw:text-sm tw:text-text-primary">
                  <input type="checkbox" className="tw:h-4 tw:w-4 tw:accent-gold" checked={form.isActive} onChange={(e) => update("isActive", e.target.checked)} />
                  Active
                </label>
              </div>
              <PrimaryButton type="submit" disabled={busy}>
                {busy ? "Saving..." : editingId === null ? "Create category" : "Save changes"}
              </PrimaryButton>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
