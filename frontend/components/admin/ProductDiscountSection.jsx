"use client";

import { useEffect, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";
import FormField, { TextInput, SelectInput } from "@/components/admin/ui/FormField";
import { DangerButton, SecondaryButton } from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";
import DataTable from "@/components/admin/ui/DataTable";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { LoadingState, EmptyState } from "@/components/admin/ui/States";

function toDateInputValue(date) {
  return date.toISOString().slice(0, 10);
}

const EMPTY_FORM = {
  productVariantId: "",
  discountPercentage: "",
  startDate: toDateInputValue(new Date()),
  endDate: "",
};

export default function ProductDiscountSection({ productId, productType, variants }) {
  const [discounts, setDiscounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);

  const isVariantProduct = productType === "Variant";

  function load() {
    setLoading(true);
    adminRequest(`/products/${productId}/discounts`)
      .then(setDiscounts)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  async function submit() {
    setError("");

    // These fields are deliberately not HTML-`required`: this section lives inside the main
    // product <form>, and a `required` attribute there would block saving the whole product
    // whenever a discount isn't being added, not just this one action. Validated here instead,
    // only when the admin actually clicks "Add discount".
    if (isVariantProduct && !form.productVariantId) {
      setError("Choose which option this discount applies to.");
      return;
    }
    if (!form.discountPercentage || Number(form.discountPercentage) <= 0) {
      setError("Enter a discount percentage.");
      return;
    }
    if (!form.startDate || !form.endDate) {
      setError("Choose a start and end date.");
      return;
    }

    setBusy(true);
    try {
      await adminRequest(`/products/${productId}/discounts`, {
        method: "POST",
        body: {
          productVariantId: isVariantProduct ? Number(form.productVariantId) : null,
          discountPercentage: Number(form.discountPercentage),
          startDate: new Date(form.startDate).toISOString(),
          endDate: new Date(form.endDate).toISOString(),
        },
      });
      setForm(EMPTY_FORM);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function cancelDiscount(discountId) {
    setError("");
    try {
      await adminRequest(`/products/${productId}/discounts/${discountId}/cancel`, { method: "PATCH" });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const activeVariants = (variants ?? []).filter((v) => v.id);

  return (
    <section>
      <h2 className="tw:mb-2 tw:text-sm tw:font-semibold tw:text-text-primary">Discount</h2>
      {error && <Alert tone="danger" className="tw:mb-2">{error}</Alert>}

      {/* A plain div, not a <form> - this section lives inside ProductForm's own outer <form>,
          and nested <form> elements are invalid HTML and trigger a hydration error. */}
      <div className="tw:mb-3 tw:grid tw:grid-cols-2 tw:gap-2 tw:md:grid-cols-12 tw:md:items-end">
        {isVariantProduct && (
          <FormField label="Option" className="tw:md:col-span-3">
            <SelectInput
              value={form.productVariantId}
              onChange={(e) => setForm((f) => ({ ...f, productVariantId: e.target.value }))}
            >
              <option value="">Choose an option...</option>
              {activeVariants.map((v) => (
                <option key={v.id} value={v.id}>{v.variantName}</option>
              ))}
            </SelectInput>
          </FormField>
        )}
        <FormField label="Discount %" className="tw:md:col-span-2">
          <TextInput
            type="number" min="0.01" max="100" step="0.01"
            value={form.discountPercentage}
            onChange={(e) => setForm((f) => ({ ...f, discountPercentage: e.target.value }))}
          />
        </FormField>
        <FormField label="Start date" className="tw:md:col-span-3">
          <TextInput
            type="date"
            value={form.startDate}
            onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
          />
        </FormField>
        <FormField label="End date" className="tw:md:col-span-3">
          <TextInput
            type="date"
            value={form.endDate}
            onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
          />
        </FormField>
        <div className="tw:md:col-span-1">
          <SecondaryButton type="button" onClick={submit} disabled={busy || (isVariantProduct && activeVariants.length === 0)}>
            {busy ? "Saving..." : "Add discount"}
          </SecondaryButton>
        </div>
        {isVariantProduct && activeVariants.length === 0 && (
          <div className="tw:md:col-span-12"><p className="tw:text-sm tw:text-text-secondary">Add and save at least one option first.</p></div>
        )}
      </div>

      {loading && <LoadingState />}

      {!loading && discounts.length > 0 && (
        <DataTable>
          <thead>
            <tr>
              <th>Option</th>
              <th className="tw:text-right">Original</th>
              <th className="tw:text-right">%</th>
              <th className="tw:text-right">Final</th>
              <th>Start</th>
              <th>End</th>
              <th>Status</th>
              <th>By</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {discounts.map((d) => (
              <tr key={d.id}>
                <td>{d.variantName ?? "Whole product"}</td>
                <td className="tw:text-right">{d.originalPriceSnapshot}</td>
                <td className="tw:text-right">{d.discountPercentage}%</td>
                <td className="tw:text-right">{d.finalPriceSnapshot}</td>
                <td>{formatDateTime(d.startDate)}</td>
                <td>{formatDateTime(d.endDate)}</td>
                <td><StatusBadge status={d.effectiveStatus} /></td>
                <td>{d.createdByEmail ?? "-"}</td>
                <td className="tw:text-right">
                  {(d.effectiveStatus === "Active" || d.effectiveStatus === "Scheduled") && (
                    <DangerButton type="button" onClick={() => cancelDiscount(d.id)}>Cancel</DangerButton>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
      {!loading && discounts.length === 0 && <EmptyState message="No discounts yet." />}
    </section>
  );
}
