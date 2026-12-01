"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminRequest } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import { TextInput, SelectInput } from "@/components/admin/ui/FormField";
import Button, { PrimaryButton, SecondaryButton } from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";
import DataTable from "@/components/admin/ui/DataTable";
import Pagination from "@/components/admin/ui/Pagination";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { LoadingState, ErrorState, EmptyState } from "@/components/admin/ui/States";

const PAGE_SIZE = 25;
const STATUSES = ["Draft", "Published", "Unpublished"];

export default function AdminNoShopVideosPage() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [categories, setCategories] = useState([]);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    adminRequest("/noshop/categories").then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    adminRequest("/noshop/videos", { query: { search: query, status, categoryId, page, pageSize: PAGE_SIZE } })
      .then((data) => active && setResult(data))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [query, status, categoryId, page]);

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }

  function reload() {
    adminRequest("/noshop/videos", { query: { search: query, status, categoryId, page, pageSize: PAGE_SIZE } })
      .then(setResult)
      .catch((err) => setActionError(err.message));
  }

  async function toggleStatus(video, nextStatus) {
    setActionError("");
    try {
      await adminRequest(`/noshop/videos/${video.id}/status`, { method: "PATCH", body: { status: nextStatus } });
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function deleteVideo(video) {
    if (!window.confirm(`Delete "${video.title}"? This cannot be undone.`)) return;
    setActionError("");
    try {
      await adminRequest(`/noshop/videos/${video.id}`, { method: "DELETE" });
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE)) : 1;

  return (
    <div>
      <PageHeader
        title="No Shop videos"
        actions={<Link href="/admin/noshop-videos/new"><PrimaryButton>New video</PrimaryButton></Link>}
      />

      <form onSubmit={applySearch} className="tw:mb-3 tw:flex tw:flex-wrap tw:items-center tw:gap-2">
        <TextInput className="tw:max-w-xs" placeholder="Search title or slug" value={search} onChange={(e) => setSearch(e.target.value)} />
        <SelectInput className="tw:w-auto" value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </SelectInput>
        <SelectInput className="tw:w-auto" value={categoryId} onChange={(e) => { setPage(1); setCategoryId(e.target.value); }}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </SelectInput>
        <SecondaryButton type="submit">Search</SecondaryButton>
      </form>

      {error && <ErrorState message={error} />}
      {actionError && <Alert tone="danger" className="tw:mb-3">{actionError}</Alert>}
      {!result && !error && <LoadingState />}

      {result && (
        <>
          {result.items.length === 0 ? (
            <EmptyState message="No videos found." />
          ) : (
            <DataTable>
              <thead>
                <tr>
                  <th>Thumbnail</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Featured</th>
                  <th>Status</th>
                  <th className="tw:text-right">Order</th>
                  <th>Created</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {result.items.map((v) => (
                  <tr key={v.id}>
                    <td><img src={v.thumbnailUrl} alt="" width={64} className="tw:rounded-md" /></td>
                    <td><Link href={`/admin/noshop-videos/${v.id}`} className="tw:font-medium tw:text-chocolate tw:hover:underline">{v.title}</Link></td>
                    <td>{v.categoryName}</td>
                    <td>{v.videoType}</td>
                    <td><StatusBadge status={v.isFeatured ? "Yes" : "No"} /></td>
                    <td><StatusBadge status={v.status} tone={v.status === "Published" ? "success" : v.status === "Draft" ? "neutral" : "warning"} /></td>
                    <td className="tw:text-right">{v.displayOrder}</td>
                    <td>{new Date(v.createdAt).toLocaleDateString()}</td>
                    <td className="tw:text-right">
                      <div className="tw:flex tw:flex-wrap tw:justify-end tw:gap-1">
                        {v.status !== "Published" && (
                          <Button variant="outlineSuccess" onClick={() => toggleStatus(v, "Published")}>Publish</Button>
                        )}
                        {v.status === "Published" && (
                          <Button variant="secondary" onClick={() => toggleStatus(v, "Unpublished")}>Unpublish</Button>
                        )}
                        <Button variant="outlineDanger" onClick={() => deleteVideo(v)}>Delete</Button>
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
