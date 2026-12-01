// Label + control wrapper - the control itself (TextInput/SelectInput/children) is passed in so
// this stays a plain layout component, not a form-state manager.
export default function FormField({ label, htmlFor, className = "", children }) {
  return (
    <div className={`tw:flex tw:flex-col tw:gap-1 ${className}`}>
      {label && (
        <label htmlFor={htmlFor} className="tw:text-xs tw:font-medium tw:text-text-secondary">
          {label}
        </label>
      )}
      {children}
    </div>
  );
}

const fieldClasses =
  "tw:w-full tw:rounded-md tw:border tw:border-admin-border tw:bg-admin-white tw:px-3 tw:py-1.5 tw:text-sm tw:text-text-primary tw:focus:outline-none tw:focus:ring-2 tw:focus:ring-gold/50 tw:focus:border-gold";

export function TextInput({ className = "", ...props }) {
  return <input className={`${fieldClasses} ${className}`} {...props} />;
}

export function Textarea({ className = "", ...props }) {
  return <textarea className={`${fieldClasses} ${className}`} {...props} />;
}

export function SelectInput({ className = "", children, ...props }) {
  return (
    <select className={`${fieldClasses} ${className}`} {...props}>
      {children}
    </select>
  );
}
