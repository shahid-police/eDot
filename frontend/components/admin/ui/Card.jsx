// Generic bordered white panel used to group related content (a detail sidebar section, a small
// form, a report block) - the same visual container StatCard/DataTable already use, just without
// their specific internal layout.
export default function Card({ title, actions, className = "", children }) {
  return (
    <div className={`tw:rounded-lg tw:border tw:border-admin-border tw:bg-admin-white tw:p-4 ${className}`}>
      {(title || actions) && (
        <div className="tw:mb-3 tw:flex tw:items-center tw:justify-between tw:gap-2">
          {title && <h2 className="tw:text-sm tw:font-semibold tw:text-text-primary">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </div>
  );
}
