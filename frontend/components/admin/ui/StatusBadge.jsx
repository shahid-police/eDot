// Always renders the status text itself, never just a colored dot - color reinforces meaning but
// is never the only signal (screen readers and colorblind users still get the real word).
const TONE_BY_STATUS = {
  // Orders
  Pending: "warning",
  Confirmed: "info",
  Processing: "info",
  Packed: "info",
  Shipped: "info",
  OutForDelivery: "info",
  Delivered: "success",
  Cancelled: "danger",
  Returned: "danger",
  Refunded: "danger",
  // Payments
  Captured: "success",
  Failed: "danger",
  // Generic
  Active: "success",
  Inactive: "neutral",
  Suspended: "danger",
  Deactivated: "neutral",
  Yes: "success",
  No: "neutral",
};

const TONE_CLASSES = {
  success: "tw:bg-admin-success/10 tw:text-admin-success",
  warning: "tw:bg-admin-warning/10 tw:text-admin-warning",
  danger: "tw:bg-admin-danger/10 tw:text-admin-danger",
  info: "tw:bg-admin-info/10 tw:text-admin-info",
  neutral: "tw:bg-text-secondary/10 tw:text-text-secondary",
};

export default function StatusBadge({ status, tone }) {
  const resolvedTone = tone || TONE_BY_STATUS[status] || "neutral";
  return (
    <span className={`tw:inline-flex tw:items-center tw:rounded-full tw:px-2.5 tw:py-0.5 tw:text-xs tw:font-medium ${TONE_CLASSES[resolvedTone]}`}>
      {status}
    </span>
  );
}
