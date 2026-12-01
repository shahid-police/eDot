"use client";

import Link from "next/link";

// Fixed on desktop (collapsible to icon-only), an overlay drawer on mobile/tablet - both driven
// by the same `collapsed`/`mobileOpen` state from AdminShell, so there is one source of truth for
// "is the sidebar showing labels right now".
export default function AdminSidebar({ items, pathname, collapsed, mobileOpen, onCloseMobile }) {
  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={onCloseMobile}
          className="tw:fixed tw:inset-0 tw:z-40 tw:bg-chocolate/40 tw:lg:hidden"
        />
      )}
      <aside
        className={`tw:fixed tw:inset-y-0 tw:left-0 tw:z-50 tw:flex tw:flex-col tw:border-r tw:border-admin-border tw:bg-chocolate tw:transition-transform tw:duration-200 tw:lg:translate-x-0 ${
          collapsed ? "tw:w-16" : "tw:w-64"
        } ${mobileOpen ? "tw:translate-x-0" : "tw:-translate-x-full"}`}
      >
        <div className="tw:flex tw:h-16 tw:flex-shrink-0 tw:items-center tw:gap-2 tw:border-b tw:border-admin-white/10 tw:px-4">
          <span className="tw:text-lg tw:font-semibold tw:tracking-wide tw:text-gold">E.</span>
          {!collapsed && <span className="tw:text-sm tw:text-admin-white/70">Admin</span>}
        </div>
        <nav className="tw:flex-1 tw:overflow-y-auto tw:py-3">
          {items.map((item) => {
            const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                onClick={onCloseMobile}
                className={`tw:mx-2 tw:mb-0.5 tw:flex tw:items-center tw:gap-3 tw:rounded-md tw:px-3 tw:py-2 tw:text-sm tw:transition-colors ${
                  active
                    ? "tw:bg-gold tw:text-chocolate tw:font-medium"
                    : "tw:text-admin-white/80 tw:hover:bg-admin-white/10 tw:hover:text-admin-white"
                }`}
              >
                <i className={`${item.icon} tw:flex-shrink-0 tw:text-base`} />
                {!collapsed && <span className="tw:truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
