"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminRequest } from "@/lib/admin/api";
import { formatPrice } from "@/lib/format/price";
import PageHeader from "@/components/admin/ui/PageHeader";
import { PrimaryButton, SecondaryButton } from "@/components/admin/ui/Button";
import { TextInput, SelectInput } from "@/components/admin/ui/FormField";
import DataTable from "@/components/admin/ui/DataTable";
import Pagination from "@/components/admin/ui/Pagination";
import { LoadingState, ErrorState, EmptyState } from "@/components/admin/ui/States";

const PAGE_SIZE = 25;

const PREFERENCE_TONE = {
  Budget: "tw:bg-admin-success/10 tw:text-admin-success",
  Premium: "tw:bg-admin-info/10 tw:text-admin-info",
  Luxury: "tw:bg-gold/15 tw:text-chocolate",
};

function ShoppingPreferenceBadge({ value }) {
  const tone = value ? PREFERENCE_TONE[value] : "tw:bg-text-secondary/10 tw:text-text-secondary";
  return (
    <span className={`tw:inline-flex tw:items-center tw:rounded-full tw:px-2.5 tw:py-0.5 tw:text-xs tw:font-medium ${tone}`}>
      {value || "Unassigned"}
    </span>
  );
}

export default function AdminProductsPage() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [productType, setProductType] = useState("");
  const [isActive, setIsActive] = useState("");
  const [shoppingPreference, setShoppingPreference] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  const [sortBy, setSortBy] = useState("");
  const [sortDescending, setSortDescending] = useState(false);

  useEffect(() => {
    adminRequest("/categories").then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    adminRequest("/products", {
      query: { search: query, categoryId, productType, isActive, shoppingPreference, sortBy, sortDescending, page, pageSize: PAGE_SIZE },
    })
      .then((data) => active && setResult(data))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [query, categoryId, productType, isActive, shoppingPreference, sortBy, sortDescending, page]);

  // Clicking the active column flips direction; clicking a different column starts ascending.
  function toggleSort(column) {
    setPage(1);
    if (sortBy === column) {
      setSortDescending((d) => !d);
    } else {
      setSortBy(column);
      setSortDescending(false);
    }
  }

  function SortableHeader({ column, children, align }) {
    const active = sortBy === column;
    const arrow = active ? (sortDescending ? " ↓" : " ↑") : "";
    return (
      <th
        role="button"
        tabIndex={0}
        onClick={() => toggleSort(column)}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && toggleSort(column)}
        className={`tw:cursor-pointer tw:select-none tw:hover:text-text-primary ${align === "right" ? "tw:text-right" : ""}`}
      >
        {children}{arrow}
      </th>
    );
  }

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }

  function resetFilterPage(setter) {
    return (value) => {
      setPage(1);
      setter(value);
    };
  }

  const hasFilters = categoryId || productType || isActive || shoppingPreference || query || sortBy;
  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE)) : 1;

  return (
    <div>
      <PageHeader
        title="Products"
        description="Manage the catalog shown on the storefront."
        actions={
          <Link href="/admin/products/new">
            <PrimaryButton>New product</PrimaryButton>
          </Link>
        }
      />

      <form onSubmit={applySearch} className="tw:mb-4 tw:flex tw:flex-wrap tw:items-center tw:gap-2">
        <TextInput
          className="tw:max-w-xs"
          placeholder="Search name, SKU or slug"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <SecondaryButton type="submit">Search</SecondaryButton>

        <SelectInput className="tw:w-auto" value={categoryId} onChange={(e) => resetFilterPage(setCategoryId)(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </SelectInput>

        <SelectInput className="tw:w-auto" value={productType} onChange={(e) => resetFilterPage(setProductType)(e.target.value)}>
          <option value="">All types</option>
          <option value="Simple">Simple</option>
          <option value="Variant">Variant</option>
        </SelectInput>

        <SelectInput className="tw:w-auto" value={isActive} onChange={(e) => resetFilterPage(setIsActive)(e.target.value)}>
          <option value="">Active + Inactive</option>
          <option value="true">Active only</option>
          <option value="false">Inactive only</option>
        </SelectInput>

        <SelectInput className="tw:w-auto" value={shoppingPreference} onChange={(e) => resetFilterPage(setShoppingPreference)(e.target.value)}>
          <option value="">All preferences</option>
          <option value="Budget">Budget</option>
          <option value="Premium">Premium</option>
          <option value="Luxury">Luxury</option>
          <option value="Unassigned">Unassigned</option>
        </SelectInput>

        {hasFilters && (
          <SecondaryButton
            type="button"
            onClick={() => {
              setSearch(""); setQuery(""); setCategoryId(""); setProductType(""); setIsActive("");
              setShoppingPreference(""); setSortBy(""); setSortDescending(false); setPage(1);
            }}
          >
            Clear filters
          </SecondaryButton>
        )}
      </form>

      {error && <ErrorState message={error} />}
      {!result && !error && <LoadingState />}

      {result && (
        <>
          {result.items.length === 0 ? (
            <EmptyState message="No products found." />
          ) : (
            <DataTable>
              <thead>
                <tr>
                  <SortableHeader column="sku">SKU</SortableHeader>
                  <SortableHeader column="name">Name</SortableHeader>
                  <SortableHeader column="category">Category</SortableHeader>
                  <SortableHeader column="type">Type</SortableHeader>
                  <SortableHeader column="price" align="right">Price</SortableHeader>
                  <SortableHeader column="stock" align="right">Stock</SortableHeader>
                  <SortableHeader column="active">Active</SortableHeader>
                  <th>Preference</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link href={`/admin/products/${p.id}`} className="tw:font-medium tw:text-chocolate tw:hover:underline">
                        {p.sku}
                      </Link>
                    </td>
                    <td>{p.name}</td>
                    <td>{p.categoryName}</td>
                    <td>{p.productType}</td>
                    <td className="tw:text-right">{formatPrice(p.salePrice ?? p.price)}</td>
                    <td className="tw:text-right">{p.productType === "Variant" ? "per option" : p.stockQuantity}</td>
                    <td>{p.isActive ? "Yes" : "No"}</td>
                    <td><ShoppingPreferenceBadge value={p.shoppingPreference} /></td>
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
