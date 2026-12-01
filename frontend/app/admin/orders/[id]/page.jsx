"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { adminRequest, formatDateTime, ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/admin/api";
import { formatPrice } from "@/lib/format/price";
import Card from "@/components/admin/ui/Card";
import FormField, { TextInput, SelectInput } from "@/components/admin/ui/FormField";
import { PrimaryButton } from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";
import DataTable from "@/components/admin/ui/DataTable";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { LoadingState, ErrorState } from "@/components/admin/ui/States";

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [nextStatus, setNextStatus] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [nextPayment, setNextPayment] = useState("");

  const load = useCallback(() => {
    return adminRequest(`/orders/${id}`)
      .then((data) => {
        setOrder(data);
        setError("");
      })
      .catch((err) => setError(err.message));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function changeStatus(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      const updated = await adminRequest(`/orders/${id}/status`, { method: "PUT", body: { status: nextStatus, note: statusNote || null } });
      setOrder(updated);
      setStatusNote("");
      setNotice(`Order moved to ${nextStatus}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function changePayment(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      const updated = await adminRequest(`/orders/${id}/payment-status`, { method: "PUT", body: { status: nextPayment } });
      setOrder(updated);
      setNotice(`Payment set to ${nextPayment}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  if (!order && error) return <ErrorState message={error} />;
  if (!order) return <LoadingState />;

  const address = order.shippingAddress;

  return (
    <div className="tw:flex tw:flex-col tw:gap-4">
      <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-3">
        <h1 className="tw:text-xl tw:font-semibold tw:text-text-primary">Order {order.orderNumber}</h1>
        <StatusBadge status={order.status} />
        <Link href="/admin/orders" className="tw:text-sm tw:text-text-secondary tw:hover:text-chocolate tw:hover:underline">Back to orders</Link>
      </div>

      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      <div className="tw:grid tw:grid-cols-1 tw:gap-4 tw:lg:grid-cols-12">
        <div className="tw:lg:col-span-7">
          <h2 className="tw:mb-2 tw:text-sm tw:font-semibold tw:text-text-primary">Items</h2>
          <DataTable>
            <thead>
              <tr><th>Item</th><th className="tw:text-right">Qty</th><th className="tw:text-right">Unit</th><th className="tw:text-right">Line</th></tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={index}>
                  <td>
                    {item.productName}{item.variantName ? ` (${item.variantName})` : ""}
                    <div className="tw:text-xs tw:text-text-secondary">{item.sku}</div>
                  </td>
                  <td className="tw:text-right">{item.quantity}</td>
                  <td className="tw:text-right">{formatPrice(item.unitPrice)}</td>
                  <td className="tw:text-right">{formatPrice(item.lineTotal)}</td>
                </tr>
              ))}
              <tr><td colSpan={3} className="tw:text-right">Subtotal</td><td className="tw:text-right">{formatPrice(order.subtotal)}</td></tr>
              {order.productDiscountTotal > 0 && (
                <tr><td colSpan={3} className="tw:text-right">Product discounts</td><td className="tw:text-right">-{formatPrice(order.productDiscountTotal)}</td></tr>
              )}
              <tr><td colSpan={3} className="tw:text-right">Shipping</td><td className="tw:text-right">{formatPrice(order.shippingTotal)}</td></tr>
              {order.promoCodeDiscountAmount > 0 && (
                <tr><td colSpan={3} className="tw:text-right">Promo discount ({order.appliedPromoCode})</td><td className="tw:text-right">-{formatPrice(order.promoCodeDiscountAmount)}</td></tr>
              )}
              <tr className="tw:font-semibold"><td colSpan={3} className="tw:text-right">Total</td><td className="tw:text-right">{formatPrice(order.grandTotal)}</td></tr>
            </tbody>
          </DataTable>

          <h2 className="tw:mt-6 tw:mb-2 tw:text-sm tw:font-semibold tw:text-text-primary">Payments</h2>
          <div className="tw:flex tw:flex-col tw:gap-1">
            {order.payments.map((p, index) => (
              <div key={index} className="tw:text-sm tw:text-text-secondary">
                {p.method} &middot; {p.status} &middot; {formatPrice(p.amount)}
              </div>
            ))}
          </div>

          <h2 className="tw:mt-6 tw:mb-2 tw:text-sm tw:font-semibold tw:text-text-primary">History</h2>
          <ul className="tw:flex tw:flex-col tw:gap-1 tw:text-sm tw:text-text-secondary">
            {order.history.map((h, index) => (
              <li key={index}>{formatDateTime(h.createdAt)} &middot; {h.status}{h.note ? ` · ${h.note}` : ""}</li>
            ))}
          </ul>
        </div>

        <div className="tw:lg:col-span-5 tw:flex tw:flex-col tw:gap-4">
          <div>
            <h2 className="tw:mb-2 tw:text-sm tw:font-semibold tw:text-text-primary">Customer</h2>
            <div className="tw:text-sm tw:text-text-secondary">
              {order.email}<br />{order.phone}<br />
              {address.fullName}, {address.addressLine1}{address.addressLine2 ? `, ${address.addressLine2}` : ""}, {address.city}, {address.province} {address.postalCode ?? ""}
            </div>
          </div>

          <Card title="Change order status">
            <form onSubmit={changeStatus} className="tw:flex tw:flex-col tw:gap-2">
              <FormField label="New status">
                <SelectInput value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} required>
                  <option value="">Choose...</option>
                  {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </SelectInput>
              </FormField>
              <FormField label="Note (optional)">
                <TextInput value={statusNote} onChange={(e) => setStatusNote(e.target.value)} maxLength={500} />
              </FormField>
              <PrimaryButton type="submit" disabled={!nextStatus}>Update status</PrimaryButton>
              <div className="tw:text-xs tw:text-text-secondary">Cancelling or returning an order puts its stock back.</div>
            </form>
          </Card>

          <Card title="Change payment status">
            <form onSubmit={changePayment} className="tw:flex tw:flex-col tw:gap-2">
              <FormField label="New payment status">
                <SelectInput value={nextPayment} onChange={(e) => setNextPayment(e.target.value)} required>
                  <option value="">Choose...</option>
                  {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </SelectInput>
              </FormField>
              <PrimaryButton type="submit" disabled={!nextPayment}>Update payment</PrimaryButton>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
