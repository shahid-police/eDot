"use client";

import { useEffect, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import StatCard from "@/components/admin/ui/StatCard";
import { SecondaryButton } from "@/components/admin/ui/Button";
import { TextInput, SelectInput } from "@/components/admin/ui/FormField";
import DataTable from "@/components/admin/ui/DataTable";
import Pagination from "@/components/admin/ui/Pagination";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { LoadingState, ErrorState, EmptyState } from "@/components/admin/ui/States";

const PAGE_SIZE = 25;

const SUBSCRIPTION_STATUSES = ["Active", "Notified", "Unsubscribed"];
const NOTIFICATION_STATUSES = ["Pending", "Queued", "Sent", "Delivered", "Read", "Failed"];

const STATUS_TONE = {
  Active: "info",
  Notified: "success",
  Unsubscribed: "neutral",
  Pending: "neutral",
  Queued: "info",
  Sent: "info",
  Delivered: "success",
  Read: "success",
  Failed: "danger",
};

export default function AdminBackInStockPage() {
  const [summary, setSummary] = useState(null);
  const [summaryError, setSummaryError] = useState("");
  const [summaryReload, setSummaryReload] = useState(0);

  const [subSearch, setSubSearch] = useState("");
  const [subQuery, setSubQuery] = useState("");
  const [subStatus, setSubStatus] = useState("");
  const [subPage, setSubPage] = useState(1);
  const [subResult, setSubResult] = useState(null);
  const [subError, setSubError] = useState("");

  const [notifStatus, setNotifStatus] = useState("");
  const [notifPage, setNotifPage] = useState(1);
  const [notifResult, setNotifResult] = useState(null);
  const [notifError, setNotifError] = useState("");

  useEffect(() => {
    let active = true;
    adminRequest("/back-in-stock/summary")
      .then((data) => active && setSummary(data))
      .catch((err) => active && setSummaryError(err.message));
    return () => { active = false; };
  }, [summaryReload]);

  useEffect(() => {
    let active = true;
    adminRequest("/back-in-stock/subscriptions", { query: { search: subQuery, status: subStatus, page: subPage, pageSize: PAGE_SIZE } })
      .then((data) => active && setSubResult(data))
      .catch((err) => active && setSubError(err.message));
    return () => { active = false; };
  }, [subQuery, subStatus, subPage]);

  useEffect(() => {
    let active = true;
    adminRequest("/back-in-stock/notifications", { query: { status: notifStatus, page: notifPage, pageSize: PAGE_SIZE } })
      .then((data) => active && setNotifResult(data))
      .catch((err) => active && setNotifError(err.message));
    return () => { active = false; };
  }, [notifStatus, notifPage]);

  function applySubSearch(event) {
    event.preventDefault();
    setSubPage(1);
    setSubQuery(subSearch.trim());
  }

  const subTotalPages = subResult ? Math.max(1, Math.ceil(subResult.totalCount / PAGE_SIZE)) : 1;
  const notifTotalPages = notifResult ? Math.max(1, Math.ceil(notifResult.totalCount / PAGE_SIZE)) : 1;

  const stats = summary && [
    ["Active subscriptions", summary.activeSubscriptions, "icon-return", "info"],
    ["Notified", summary.notifiedSubscriptions, "icon-check-circle", "success"],
    ["Unsubscribed", summary.unsubscribedSubscriptions, "icon-close", "neutral"],
    ["Pending sends", summary.pendingNotifications, "icon-clip-board", "warning"],
    ["Queued", summary.queuedNotifications, "icon-thunder", "info"],
    ["Sent", summary.sentNotifications, "icon-send", "info"],
    ["Delivered", summary.deliveredNotifications, "icon-delivery", "success"],
    ["Read", summary.readNotifications, "icon-note", "success"],
    ["Failed", summary.failedNotifications, "icon-shield", "danger"],
  ];

  return (
    <div>
      <PageHeader title="Back in Stock" description="WhatsApp restock subscriptions and their notification history." />

      {summaryError && <ErrorState message={summaryError} />}
      {!summary && !summaryError && <LoadingState />}
      {stats && (
        <div className="tw:mb-6 tw:grid tw:grid-cols-2 tw:gap-3 tw:md:grid-cols-3 tw:xl:grid-cols-5">
          {stats.map(([label, value, icon, tone]) => (
            <StatCard key={label} label={label} value={value} icon={icon} tone={tone} />
          ))}
        </div>
      )}

      <div className="tw:mb-2 tw:flex tw:items-center tw:justify-between">
        <h2 className="tw:text-sm tw:font-semibold tw:text-text-primary">Subscriptions</h2>
        <SecondaryButton onClick={() => setSummaryReload((n) => n + 1)}>Refresh stats</SecondaryButton>
      </div>

      <form onSubmit={applySubSearch} className="tw:mb-3 tw:flex tw:flex-wrap tw:items-center tw:gap-2">
        <TextInput className="tw:max-w-xs" placeholder="Customer, number, or product" value={subSearch} onChange={(e) => setSubSearch(e.target.value)} />
        <SecondaryButton type="submit">Search</SecondaryButton>
        <SelectInput className="tw:w-auto" value={subStatus} onChange={(e) => { setSubPage(1); setSubStatus(e.target.value); }}>
          <option value="">All statuses</option>
          {SUBSCRIPTION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </SelectInput>
      </form>

      {subError && <ErrorState message={subError} />}
      {!subResult && !subError && <LoadingState />}

      {subResult && (
        <>
          {subResult.items.length === 0 ? (
            <EmptyState message="No subscriptions match." />
          ) : (
            <DataTable>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Customer</th>
                  <th>WhatsApp number</th>
                  <th>Status</th>
                  <th>Subscribed</th>
                  <th>Notified</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {subResult.items.map((s) => (
                  <tr key={s.id}>
                    <td>{s.productName}{s.variantName ? ` - ${s.variantName}` : ""}</td>
                    <td>{s.customerName}</td>
                    <td>{s.whatsAppNumber}</td>
                    <td><StatusBadge status={s.status} tone={STATUS_TONE[s.status]} /></td>
                    <td>{formatDateTime(s.subscribedAt)}</td>
                    <td>{formatDateTime(s.notifiedAt)}</td>
                    <td className="tw:text-right">
                      <a
                        className="tw:inline-flex tw:items-center tw:justify-center tw:rounded-md tw:bg-admin-success tw:px-3 tw:py-1.5 tw:text-sm tw:font-medium tw:text-admin-white tw:hover:brightness-90"
                        href={s.whatsAppChatUrl}
                        target="whatsapp-chat"
                        rel="noopener noreferrer"
                      >
                        WhatsApp
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
          <Pagination page={subPage} totalPages={subTotalPages} onPrevious={() => setSubPage(subPage - 1)} onNext={() => setSubPage(subPage + 1)} />
        </>
      )}

      <h2 className="tw:mt-6 tw:mb-2 tw:text-sm tw:font-semibold tw:text-text-primary">Notification history</h2>

      <div className="tw:mb-3 tw:flex tw:flex-wrap tw:gap-2">
        <SelectInput className="tw:w-auto" value={notifStatus} onChange={(e) => { setNotifPage(1); setNotifStatus(e.target.value); }}>
          <option value="">All statuses</option>
          {NOTIFICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </SelectInput>
      </div>

      {notifError && <ErrorState message={notifError} />}
      {!notifResult && !notifError && <LoadingState />}

      {notifResult && (
        <>
          {notifResult.items.length === 0 ? (
            <EmptyState message="No notifications match." />
          ) : (
            <DataTable>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>WhatsApp number</th>
                  <th>Status</th>
                  <th className="tw:text-right">Retries</th>
                  <th>Sent</th>
                  <th>Delivered</th>
                  <th>Failure reason</th>
                </tr>
              </thead>
              <tbody>
                {notifResult.items.map((n) => (
                  <tr key={n.id}>
                    <td>{n.productName}</td>
                    <td>{n.whatsAppNumber}</td>
                    <td><StatusBadge status={n.status} tone={STATUS_TONE[n.status]} /></td>
                    <td className="tw:text-right">{n.retryCount}</td>
                    <td>{formatDateTime(n.sentAt)}</td>
                    <td>{formatDateTime(n.deliveredAt)}</td>
                    <td className="tw:text-sm tw:text-admin-danger">{n.failureReason || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
          <Pagination page={notifPage} totalPages={notifTotalPages} onPrevious={() => setNotifPage(notifPage - 1)} onNext={() => setNotifPage(notifPage + 1)} />
        </>
      )}
    </div>
  );
}
