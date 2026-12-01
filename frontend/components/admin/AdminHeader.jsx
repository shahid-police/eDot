"use client";

// Top bar: mobile sidebar toggle + desktop collapse toggle, and the signed-in admin + logout
// (reusing AdminShell's existing clearAdminToken/router.replace logout - this component only
// renders the button, the real logic stays in AdminShell).
export default function AdminHeader({ onToggleMobile, onToggleCollapsed, adminEmail, onSignOut }) {
  return (
    <header className="tw:sticky tw:top-0 tw:z-30 tw:flex tw:h-16 tw:items-center tw:justify-between tw:gap-3 tw:border-b tw:border-admin-border tw:bg-admin-white tw:px-4">
      <div className="tw:flex tw:items-center tw:gap-2">
        <button
          type="button"
          aria-label="Open menu"
          onClick={onToggleMobile}
          className="tw:flex tw:h-9 tw:w-9 tw:items-center tw:justify-center tw:rounded-md tw:text-text-primary tw:hover:bg-ivory tw:lg:hidden"
        >
          <i className="icon-sidebar" />
        </button>
        <button
          type="button"
          aria-label="Collapse sidebar"
          onClick={onToggleCollapsed}
          className="tw:hidden tw:h-9 tw:w-9 tw:items-center tw:justify-center tw:rounded-md tw:text-text-primary tw:hover:bg-ivory tw:lg:flex"
        >
          <i className="icon-sidebar" />
        </button>
      </div>
      <div className="tw:flex tw:items-center tw:gap-3">
        {adminEmail && <span className="tw:hidden tw:text-sm tw:text-text-secondary tw:sm:inline">{adminEmail}</span>}
        <button
          type="button"
          onClick={onSignOut}
          className="tw:rounded-md tw:border tw:border-admin-border tw:px-3 tw:py-1.5 tw:text-sm tw:font-medium tw:text-text-primary tw:hover:bg-ivory"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
