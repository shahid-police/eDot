// Inline banner for page-level notices/errors - distinct from ErrorState (which replaces an
// entire panel while data is missing) and from StatusBadge (which labels a single row's status).
const TONE_CLASSES = {
  success: "tw:border-admin-success/30 tw:bg-admin-success/10 tw:text-admin-success",
  danger: "tw:border-admin-danger/30 tw:bg-admin-danger/10 tw:text-admin-danger",
  warning: "tw:border-admin-warning/30 tw:bg-admin-warning/10 tw:text-admin-warning",
  info: "tw:border-admin-info/30 tw:bg-admin-info/10 tw:text-admin-info",
};

export default function Alert({ tone = "info", children, className = "" }) {
  return (
    <div className={`tw:rounded-md tw:border tw:px-4 tw:py-2.5 tw:text-sm ${TONE_CLASSES[tone]} ${className}`}>
      {children}
    </div>
  );
}
