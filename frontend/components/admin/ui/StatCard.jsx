// A single dashboard summary tile - label + value, optional icomoon icon. `tone` colors the icon
// tile so a page with several stat groups (orders/revenue/stock/etc.) can tell them apart at a
// glance instead of every tile using the same gold icon regardless of what it represents.
const TONE_CLASSES = {
  gold: "tw:bg-ivory tw:text-gold",
  success: "tw:bg-admin-success/10 tw:text-admin-success",
  warning: "tw:bg-admin-warning/10 tw:text-admin-warning",
  danger: "tw:bg-admin-danger/10 tw:text-admin-danger",
  info: "tw:bg-admin-info/10 tw:text-admin-info",
  chocolate: "tw:bg-chocolate/10 tw:text-chocolate",
  neutral: "tw:bg-text-secondary/10 tw:text-text-secondary",
};

export default function StatCard({ label, value, icon, tone = "gold" }) {
  return (
    <div className="tw:flex tw:items-center tw:gap-3 tw:rounded-lg tw:border tw:border-admin-border tw:bg-admin-white tw:p-4">
      {icon && (
        <span className={`tw:flex tw:h-10 tw:w-10 tw:flex-shrink-0 tw:items-center tw:justify-center tw:rounded-md tw:text-base ${TONE_CLASSES[tone]}`}>
          <i className={icon} />
        </span>
      )}
      <div>
        <div className="tw:text-xs tw:text-text-secondary">{label}</div>
        <div className="tw:text-lg tw:font-semibold tw:text-text-primary">{value}</div>
      </div>
    </div>
  );
}
