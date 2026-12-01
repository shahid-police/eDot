"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminRequest, formatDateTime } from "@/lib/admin/api";
import { formatPrice } from "@/lib/format/price";
import PageHeader from "@/components/admin/ui/PageHeader";
import StatCard from "@/components/admin/ui/StatCard";
import DataTable from "@/components/admin/ui/DataTable";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { LoadingState, ErrorState, EmptyState } from "@/components/admin/ui/States";

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    adminRequest("/dashboard")
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <ErrorState message={error} />;
  if (!data) return <LoadingState />;

  const stats = [
    ["Orders today (UTC)", data.ordersToday, "icon-delivery", "info"],
    ["Pending orders", data.pendingOrders, "icon-clip-board", "warning"],
    ["Revenue (excl. cancelled/refunded)", formatPrice(data.revenue), "icon-credit-card", "success"],
    ["Total orders", data.totalOrders, "icon-dou-bag", "chocolate"],
    ["Customers", data.customerCount, "icon-user-2", "info"],
    ["Active products", data.activeProductCount, "icon-tag", "gold"],
    ["Low stock items", data.lowStockCount, "icon-box", "danger"],
    ["Vendor submissions pending review", data.pendingVendorSubmissionCount, "icon-shield", "warning"],
  ];

  return (
    <div>
      <PageHeader title="Dashboard" description="Live overview of today's store activity." />

      <div className="tw:grid tw:grid-cols-2 tw:gap-3 tw:mb-6 tw:md:grid-cols-4">
        {stats.map(([label, value, icon, tone]) => (
          <StatCard key={label} label={label} value={value} icon={icon} tone={tone} />
        ))}
      </div>

      <h2 className="tw:mb-2 tw:text-sm tw:font-semibold tw:text-text-primary">Recent orders</h2>
      {data.recentOrders.length === 0 ? (
        <EmptyState message="No orders yet." />
      ) : (
        <DataTable>
          <thead>
            <tr>
              <th>Order</th>
              <th>Placed</th>
              <th>Customer</th>
              <th>Status</th>
              <th>Payment</th>
              <th className="tw:text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {data.recentOrders.map((order) => (
              <tr key={order.id}>
                <td>
                  <Link href={`/admin/orders/${order.id}`} className="tw:font-medium tw:text-chocolate tw:hover:underline">
                    {order.orderNumber}
                  </Link>
                </td>
                <td>{formatDateTime(order.createdAt)}</td>
                <td>{order.email}</td>
                <td><StatusBadge status={order.status} /></td>
                <td><StatusBadge status={order.paymentStatus} /></td>
                <td className="tw:text-right">{formatPrice(order.grandTotal)}</td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </div>
  );
}
