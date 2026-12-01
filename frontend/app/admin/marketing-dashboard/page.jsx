"use client";

import { useEffect, useState } from "react";
import { adminRequest, adminDownload } from "@/lib/admin/api";
import PageHeader from "@/components/admin/ui/PageHeader";
import StatCard from "@/components/admin/ui/StatCard";
import Tabs from "@/components/admin/ui/Tabs";
import FormField, { TextInput, SelectInput } from "@/components/admin/ui/FormField";
import { SecondaryButton } from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";
import DataTable from "@/components/admin/ui/DataTable";
import { EmptyState } from "@/components/admin/ui/States";

const TABS = ["Discounts", "Promo Codes", "Commissions", "Payments"];

function useReport(path, filters) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    adminRequest(path, { query: filters })
      .then((d) => active && setData(d))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, JSON.stringify(filters)]);

  return { data, error };
}

function FilterBar({ filters, setFilters, promoters, showProductCategory }) {
  return (
    <div className="tw:mb-3 tw:flex tw:flex-wrap tw:gap-3">
      <FormField label="From">
        <TextInput type="date" value={filters.startDate} onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))} />
      </FormField>
      <FormField label="To">
        <TextInput type="date" value={filters.endDate} onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))} />
      </FormField>
      {promoters && (
        <FormField label="Promoter">
          <SelectInput className="tw:w-auto" value={filters.promoterId} onChange={(e) => setFilters((f) => ({ ...f, promoterId: e.target.value }))}>
            <option value="">All promoters</option>
            {promoters.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </SelectInput>
        </FormField>
      )}
      {showProductCategory && (
        <FormField label="Product ID">
          <TextInput type="number" min="1" className="tw:w-28" value={filters.productId} onChange={(e) => setFilters((f) => ({ ...f, productId: e.target.value }))} />
        </FormField>
      )}
    </div>
  );
}

function toQuery(filters) {
  return {
    startDate: filters.startDate ? new Date(filters.startDate).toISOString() : undefined,
    endDate: filters.endDate ? new Date(filters.endDate).toISOString() : undefined,
    promoterId: filters.promoterId || undefined,
    productId: filters.productId || undefined,
  };
}

export default function AdminMarketingDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [dashboardError, setDashboardError] = useState("");
  const [promoters, setPromoters] = useState([]);
  const [tab, setTab] = useState("Discounts");

  const [discountFilters, setDiscountFilters] = useState({ startDate: "", endDate: "", productId: "" });
  const [codeFilters, setCodeFilters] = useState({ startDate: "", endDate: "", promoterId: "" });
  const [commissionFilters, setCommissionFilters] = useState({ startDate: "", endDate: "", promoterId: "" });
  const [paymentFilters, setPaymentFilters] = useState({ startDate: "", endDate: "", promoterId: "" });

  useEffect(() => {
    adminRequest("/marketing/dashboard").then(setDashboard).catch((err) => setDashboardError(err.message));
    adminRequest("/promoters", { query: { pageSize: 200 } }).then((d) => setPromoters(d.items)).catch(() => {});
  }, []);

  const discountReport = useReport("/marketing/reports/discounts", toQuery(discountFilters));
  const codeReport = useReport("/marketing/reports/promo-codes", toQuery(codeFilters));
  const commissionReport = useReport("/marketing/reports/commissions", toQuery(commissionFilters));
  const paymentReport = useReport("/marketing/reports/payments", toQuery(paymentFilters));

  function exportCsv(path, filters, filename) {
    adminDownload(path, { query: toQuery(filters), filename }).catch((err) => alert(err.message));
  }

  const dashboardStats = dashboard && [
    ["Active discounts", dashboard.activeDiscountCount, "icon-tag", "success"],
    ["Scheduled discounts", dashboard.scheduledDiscountCount, "icon-clip-board", "info"],
    ["Expired discounts", dashboard.expiredDiscountCount, "icon-close", "neutral"],
    ["Promo codes (active/total)", `${dashboard.activePromoCodes}/${dashboard.totalPromoCodes}`, "icon-tag1", "gold"],
    ["Promo code uses", dashboard.totalPromoCodeUses, "icon-check-circle", "info"],
    ["Customer discount given", `${dashboard.totalCustomerDiscountGiven.toLocaleString()} PKR`, "icon-credit-card", "danger"],
    ["Promoters (active/total)", `${dashboard.activePromoters}/${dashboard.totalPromoters}`, "icon-gift", "gold"],
    ["Attributed orders", dashboard.attributedOrders, "icon-delivery", "info"],
    ["Total eligible sales", `${dashboard.totalEligibleSales.toLocaleString()} PKR`, "icon-diamond", "success"],
    ["Commission pending", `${dashboard.pendingCommissionAmount.toLocaleString()} PKR`, "icon-clip-board", "warning"],
    ["Commission payable", `${dashboard.payableCommissionAmount.toLocaleString()} PKR`, "icon-credit-card", "info"],
    ["Commission paid", `${dashboard.paidCommissionAmount.toLocaleString()} PKR`, "icon-diamond", "success"],
    ["Commission reversed", `${dashboard.reversedCommissionAmount.toLocaleString()} PKR`, "icon-return", "danger"],
    ["Payments recorded", dashboard.totalPayments, "icon-note", "neutral"],
    ["Total paid out", `${dashboard.totalPaymentsAmount.toLocaleString()} PKR`, "icon-credit-card", "success"],
    ["Outstanding payable balance", `${dashboard.outstandingPayableBalance.toLocaleString()} PKR`, "icon-shield", "danger"],
  ];

  return (
    <div>
      <PageHeader title="Marketing Dashboard" description="Discounts, promo codes, commissions and promoter payments at a glance." />

      {dashboardError && <Alert tone="danger" className="tw:mb-4">{dashboardError}</Alert>}
      {dashboardStats && (
        <div className="tw:mb-6 tw:grid tw:grid-cols-2 tw:gap-3 tw:md:grid-cols-3 tw:xl:grid-cols-4">
          {dashboardStats.map(([label, value, icon, tone]) => (
            <StatCard key={label} label={label} value={value} icon={icon} tone={tone} />
          ))}
        </div>
      )}

      <Tabs tabs={TABS} active={tab} onChange={setTab} />

      {tab === "Discounts" && (
        <section>
          <FilterBar filters={discountFilters} setFilters={setDiscountFilters} showProductCategory />
          <div className="tw:mb-3 tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-2">
            <div className="tw:flex tw:flex-wrap tw:gap-4 tw:text-sm">
              {discountReport.data && (
                <>
                  <span>Active: <strong>{discountReport.data.activeCount}</strong></span>
                  <span>Scheduled: <strong>{discountReport.data.scheduledCount}</strong></span>
                  <span>Expired: <strong>{discountReport.data.expiredCount}</strong></span>
                  <span>Total discount given: <strong>{discountReport.data.totalDiscountValueGiven.toLocaleString()} PKR</strong></span>
                </>
              )}
            </div>
            <SecondaryButton onClick={() => exportCsv("/marketing/reports/discounts/export", discountFilters, "product-discount-report.csv")}>
              Export CSV
            </SecondaryButton>
          </div>
          {discountReport.error && <Alert tone="danger">{discountReport.error}</Alert>}
          {discountReport.data && (
            discountReport.data.rows.length === 0 ? <EmptyState message="No data in range." /> : (
              <DataTable>
                <thead><tr><th>Product</th><th>Category</th><th className="tw:text-right">Orders</th><th className="tw:text-right">Units</th><th className="tw:text-right">Discount given</th></tr></thead>
                <tbody>
                  {discountReport.data.rows.map((r) => (
                    <tr key={r.productId}>
                      <td>{r.productName}</td>
                      <td>{r.categoryName}</td>
                      <td className="tw:text-right">{r.orderCount}</td>
                      <td className="tw:text-right">{r.unitsSold}</td>
                      <td className="tw:text-right">{r.discountValueGiven.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )
          )}
        </section>
      )}

      {tab === "Promo Codes" && (
        <section>
          <FilterBar filters={codeFilters} setFilters={setCodeFilters} promoters={promoters} />
          <div className="tw:mb-3 tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-2">
            <div className="tw:flex tw:flex-wrap tw:gap-4 tw:text-sm">
              {codeReport.data && (
                <>
                  <span>Total: <strong>{codeReport.data.totalCodes}</strong></span>
                  <span>Active: <strong>{codeReport.data.activeCodes}</strong></span>
                  <span>Inactive: <strong>{codeReport.data.inactiveCodes}</strong></span>
                  <span>Expired: <strong>{codeReport.data.expiredCodes}</strong></span>
                  <span>Discount given in range: <strong>{codeReport.data.totalDiscountGivenInRange.toLocaleString()} PKR</strong></span>
                </>
              )}
            </div>
            <SecondaryButton onClick={() => exportCsv("/marketing/reports/promo-codes/export", codeFilters, "promo-code-report.csv")}>
              Export CSV
            </SecondaryButton>
          </div>
          {codeReport.error && <Alert tone="danger">{codeReport.error}</Alert>}
          {codeReport.data && (
            <>
              <h3 className="tw:mb-2 tw:text-sm tw:font-semibold tw:text-text-primary">Most used</h3>
              {codeReport.data.mostUsed.length === 0 ? <EmptyState message="No codes." /> : (
                <DataTable>
                  <thead><tr><th>Code</th><th>Promoter</th><th>Status</th><th className="tw:text-right">Uses (all time)</th><th className="tw:text-right">Uses in range</th><th className="tw:text-right">Discount in range</th></tr></thead>
                  <tbody>
                    {codeReport.data.mostUsed.map((r) => (
                      <tr key={r.promoCodeId}>
                        <td className="tw:font-mono">{r.code}</td>
                        <td>{r.promoterName}</td>
                        <td>{r.effectiveStatus}</td>
                        <td className="tw:text-right">{r.totalUsesAllTime}</td>
                        <td className="tw:text-right">{r.usesInRange}</td>
                        <td className="tw:text-right">{r.discountGivenInRange.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              )}
              <h3 className="tw:mt-6 tw:mb-2 tw:text-sm tw:font-semibold tw:text-text-primary">Expiring within 14 days</h3>
              {codeReport.data.expiringSoon.length === 0 ? <EmptyState message="None expiring soon." /> : (
                <DataTable>
                  <thead><tr><th>Code</th><th>Promoter</th><th>Expiry</th></tr></thead>
                  <tbody>
                    {codeReport.data.expiringSoon.map((r) => (
                      <tr key={r.promoCodeId}>
                        <td className="tw:font-mono">{r.code}</td>
                        <td>{r.promoterName}</td>
                        <td>{r.expiryDate ? new Date(r.expiryDate).toLocaleDateString() : "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              )}
            </>
          )}
        </section>
      )}

      {tab === "Commissions" && (
        <section>
          <FilterBar filters={commissionFilters} setFilters={setCommissionFilters} promoters={promoters} />
          <div className="tw:mb-3 tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-2">
            <div className="tw:flex tw:flex-wrap tw:gap-4 tw:text-sm">
              {commissionReport.data && (
                <>
                  <span>Promoters (active/total): <strong>{commissionReport.data.activePromoters}/{commissionReport.data.totalPromoters}</strong></span>
                  <span>Attributed orders: <strong>{commissionReport.data.totalAttributedOrders}</strong></span>
                  <span>Eligible sales: <strong>{commissionReport.data.totalEligibleSales.toLocaleString()}</strong></span>
                </>
              )}
            </div>
            <SecondaryButton onClick={() => exportCsv("/marketing/reports/commissions/export", commissionFilters, "promoter-commission-report.csv")}>
              Export CSV
            </SecondaryButton>
          </div>
          {commissionReport.error && <Alert tone="danger">{commissionReport.error}</Alert>}
          {commissionReport.data && (
            commissionReport.data.byPromoter.length === 0 ? <EmptyState message="No data in range." /> : (
              <DataTable>
                <thead><tr><th>Promoter</th><th className="tw:text-right">Orders</th><th className="tw:text-right">Eligible sales</th><th className="tw:text-right">Pending</th><th className="tw:text-right">Approved</th><th className="tw:text-right">Payable</th><th className="tw:text-right">Paid</th><th className="tw:text-right">Reversed</th></tr></thead>
                <tbody>
                  {commissionReport.data.byPromoter.map((r) => (
                    <tr key={r.promoterId}>
                      <td>{r.promoterName}</td>
                      <td className="tw:text-right">{r.attributedOrders}</td>
                      <td className="tw:text-right">{r.totalEligibleSales.toLocaleString()}</td>
                      <td className="tw:text-right">{r.pendingAmount.toLocaleString()}</td>
                      <td className="tw:text-right">{r.approvedAmount.toLocaleString()}</td>
                      <td className="tw:text-right">{r.payableAmount.toLocaleString()}</td>
                      <td className="tw:text-right">{r.paidAmount.toLocaleString()}</td>
                      <td className="tw:text-right">{r.reversedAmount.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )
          )}
        </section>
      )}

      {tab === "Payments" && (
        <section>
          <FilterBar filters={paymentFilters} setFilters={setPaymentFilters} promoters={promoters} />
          <div className="tw:mb-3 tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-2">
            <div className="tw:flex tw:flex-wrap tw:gap-4 tw:text-sm">
              {paymentReport.data && (
                <>
                  <span>Payments: <strong>{paymentReport.data.totalPayments}</strong></span>
                  <span>Total paid: <strong>{paymentReport.data.totalPaidAmount.toLocaleString()}</strong></span>
                  <span>Outstanding: <strong>{paymentReport.data.totalOutstandingBalance.toLocaleString()}</strong></span>
                  <span>Partial settlements: <strong>{paymentReport.data.partialSettlementCount}</strong></span>
                </>
              )}
            </div>
            <SecondaryButton onClick={() => exportCsv("/marketing/reports/payments/export", paymentFilters, "promoter-payment-report.csv")}>
              Export CSV
            </SecondaryButton>
          </div>
          {paymentReport.error && <Alert tone="danger">{paymentReport.error}</Alert>}
          {paymentReport.data && (
            paymentReport.data.byPromoter.length === 0 ? <EmptyState message="No data in range." /> : (
              <DataTable>
                <thead><tr><th>Promoter</th><th className="tw:text-right">Payments</th><th className="tw:text-right">Total paid</th><th className="tw:text-right">Outstanding</th></tr></thead>
                <tbody>
                  {paymentReport.data.byPromoter.map((r) => (
                    <tr key={r.promoterId}>
                      <td>{r.promoterName}</td>
                      <td className="tw:text-right">{r.paymentCount}</td>
                      <td className="tw:text-right">{r.totalPaid.toLocaleString()}</td>
                      <td className="tw:text-right">{r.outstandingBalance.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )
          )}
        </section>
      )}
    </div>
  );
}
