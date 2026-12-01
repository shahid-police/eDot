// Standard "page title + optional description + action buttons" header used at the top of every
// migrated admin page, replacing the old plain `<h1 className="h4 mb-0">...</h1>` + stray button.
export default function PageHeader({ title, description, actions }) {
  return (
    <div className="tw:flex tw:flex-wrap tw:items-start tw:justify-between tw:gap-3 tw:mb-6">
      <div>
        <h1 className="tw:text-xl tw:font-semibold tw:text-text-primary">{title}</h1>
        {description && <p className="tw:mt-1 tw:text-sm tw:text-text-secondary">{description}</p>}
      </div>
      {actions && <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-2">{actions}</div>}
    </div>
  );
}
