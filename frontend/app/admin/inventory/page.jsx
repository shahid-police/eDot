"use client";

import { useCallback, useEffect, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import FormField, { TextInput } from "@/components/admin/ui/FormField";
import { PrimaryButton } from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";
import DataTable from "@/components/admin/ui/DataTable";
import { LoadingState, EmptyState } from "@/components/admin/ui/States";

export default function AdminInventoryPage() {
  const [lowStock, setLowStock] = useState(null);
  const [movements, setMovements] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [delta, setDelta] = useState("");
  const [note, setNote] = useState("");

  const load = useCallback(() => {
    adminRequest("/inventory/low-stock").then(setLowStock).catch((err) => setError(err.message));
    adminRequest("/inventory/movements", { query: { pageSize: 25 } }).then(setMovements).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function adjust(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      await adminRequest("/inventory/adjustments", {
        method: "POST",
        body: {
          productId: Number(productId),
          variantId: variantId ? Number(variantId) : null,
          quantityDelta: Number(delta),
          note,
        },
      });
      setNotice("Stock adjusted.");
      setDelta("");
      setNote("");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="tw:flex tw:flex-col tw:gap-6">
      <PageHeader title="Inventory" description="Low-stock items and manual stock adjustments." />

      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      <form onSubmit={adjust} className="tw:grid tw:grid-cols-2 tw:gap-3 tw:rounded-lg tw:border tw:border-admin-border tw:bg-admin-white tw:p-4 tw:md:grid-cols-6 tw:md:items-end">
        <FormField label="Product ID" className="tw:col-span-1">
          <TextInput type="number" min="1" value={productId} onChange={(e) => setProductId(e.target.value)} required />
        </FormField>
        <FormField label="Option ID (optional)" className="tw:col-span-1">
          <TextInput type="number" min="1" value={variantId} onChange={(e) => setVariantId(e.target.value)} />
        </FormField>
        <FormField label="Change (+/-)" className="tw:col-span-1">
          <TextInput type="number" value={delta} onChange={(e) => setDelta(e.target.value)} required />
        </FormField>
        <FormField label="Reason" className="tw:col-span-2">
          <TextInput value={note} onChange={(e) => setNote(e.target.value)} required maxLength={500} />
        </FormField>
        <PrimaryButton type="submit" className="tw:w-full">Adjust stock</PrimaryButton>
      </form>

      <section>
        <h2 className="tw:mb-2 tw:text-sm tw:font-semibold tw:text-text-primary">Low stock</h2>
        {!lowStock ? <LoadingState /> : lowStock.length === 0 ? (
          <EmptyState message="Nothing is low on stock." />
        ) : (
          <DataTable>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Item</th>
                <th className="tw:text-right">Stock</th>
                <th className="tw:text-right">Threshold</th>
                <th>IDs</th>
              </tr>
            </thead>
            <tbody>
              {lowStock.map((item) => (
                <tr key={`${item.productId}-${item.variantId ?? "p"}`}>
                  <td>{item.sku}</td>
                  <td>{item.name}</td>
                  <td className="tw:text-right tw:text-admin-danger tw:font-medium">{item.stockQuantity}</td>
                  <td className="tw:text-right">{item.threshold}</td>
                  <td className="tw:text-xs tw:text-text-secondary">product {item.productId}{item.variantId ? `, option ${item.variantId}` : ""}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </section>

      <section>
        <h2 className="tw:mb-2 tw:text-sm tw:font-semibold tw:text-text-primary">Recent movements</h2>
        {!movements ? <LoadingState /> : (
          <DataTable>
            <thead>
              <tr>
                <th>When</th>
                <th>Product</th>
                <th>Option</th>
                <th>Change</th>
                <th>Reason</th>
                <th>Order</th>
                <th>By</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {movements.items.map((m) => (
                <tr key={m.id}>
                  <td>{formatDateTime(m.createdAt)}</td>
                  <td>{m.productId}</td>
                  <td>{m.variantId ?? "-"}</td>
                  <td className={m.quantityDelta < 0 ? "tw:text-admin-danger" : "tw:text-admin-success"}>
                    {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                  </td>
                  <td>{m.reason}</td>
                  <td>{m.orderId ?? "-"}</td>
                  <td>{m.adminEmail ?? "system"}</td>
                  <td className="tw:text-xs">{m.note ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </section>
    </div>
  );
}
