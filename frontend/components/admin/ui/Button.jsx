// One component, one set of variant styles - PrimaryButton/SecondaryButton/DangerButton below are
// thin named wrappers (matching the spec's requested component names) rather than three separate
// implementations, so the actual button markup/focus-state/disabled handling lives in one place.
const VARIANTS = {
  primary: "tw:bg-chocolate tw:text-admin-white tw:border-transparent tw:hover:bg-black/80",
  secondary: "tw:bg-admin-white tw:text-text-primary tw:border-admin-border tw:hover:bg-ivory",
  danger: "tw:bg-admin-danger tw:text-admin-white tw:border-transparent tw:hover:bg-red-700",
  gold: "tw:bg-gold tw:text-chocolate tw:border-transparent tw:hover:brightness-95",
  success: "tw:bg-admin-success tw:text-admin-white tw:border-transparent tw:hover:brightness-90",
  warning: "tw:bg-admin-warning tw:text-admin-white tw:border-transparent tw:hover:brightness-90",
  info: "tw:bg-admin-info tw:text-admin-white tw:border-transparent tw:hover:brightness-90",
  outlineDanger: "tw:bg-transparent tw:text-admin-danger tw:border-admin-danger/40 tw:hover:bg-admin-danger/10",
  outlineWarning: "tw:bg-transparent tw:text-admin-warning tw:border-admin-warning/40 tw:hover:bg-admin-warning/10",
  outlineSuccess: "tw:bg-transparent tw:text-admin-success tw:border-admin-success/40 tw:hover:bg-admin-success/10",
  link: "tw:border-transparent tw:bg-transparent tw:text-text-secondary tw:hover:text-chocolate tw:hover:underline",
};

const SIZES = {
  sm: "tw:px-3 tw:py-1.5 tw:text-sm",
  md: "tw:px-4 tw:py-2 tw:text-sm",
};

export default function Button({ variant = "primary", size = "sm", className = "", children, ...props }) {
  return (
    <button
      className={`tw:inline-flex tw:items-center tw:justify-center tw:gap-1.5 tw:rounded-md tw:border tw:font-medium tw:transition-colors tw:focus-visible:outline tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-gold tw:disabled:opacity-50 tw:disabled:cursor-not-allowed tw:not-disabled:cursor-pointer ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function PrimaryButton(props) {
  return <Button {...props} variant="primary" />;
}

export function SecondaryButton(props) {
  return <Button {...props} variant="secondary" />;
}

export function DangerButton(props) {
  return <Button {...props} variant="danger" />;
}
