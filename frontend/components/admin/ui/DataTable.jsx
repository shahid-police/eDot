// A thin styled frame around a plain <table> - not a new table library. Callers still build their
// own <thead>/<tbody> exactly as before (sortable headers, custom cells, etc.); this just supplies
// the consistent card border, responsive horizontal-scroll wrapper, and row/header styling so
// every migrated page's table looks the same without repeating utility classes everywhere.
export default function DataTable({ children }) {
  return (
    <div className="tw:overflow-x-auto tw:rounded-lg tw:border tw:border-admin-border tw:bg-admin-white">
      <table className="tw:w-full tw:border-collapse tw:text-sm [&_th]:tw:border-b [&_th]:tw:border-admin-border [&_th]:tw:bg-ivory [&_th]:tw:px-4 [&_th]:tw:py-2.5 [&_th]:tw:text-left [&_th]:tw:text-xs [&_th]:tw:font-semibold [&_th]:tw:uppercase [&_th]:tw:tracking-wide [&_th]:tw:text-text-secondary [&_td]:tw:border-b [&_td]:tw:border-admin-border [&_td]:tw:px-4 [&_td]:tw:py-2.5 [&_td]:tw:text-text-primary [&_tr:last-child_td]:tw:border-b-0">
        {children}
      </table>
    </div>
  );
}
