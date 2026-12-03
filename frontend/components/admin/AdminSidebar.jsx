"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

// Used only when the sidebar is collapsed to icon-only width, where a group header has no room
// to render at all - every leaf link just becomes its own icon in a flat list, same as before
// grouping existed.
function flattenForIcons(items) {
  return items.flatMap((item) => (item.group ? item.items : [item]));
}

// Fixed on desktop (collapsible to icon-only), an overlay drawer on mobile/tablet - both driven
// by the same `collapsed`/`mobileOpen` state from AdminShell, so there is one source of truth for
// "is the sidebar showing labels right now". Groups (items with a `group`/`items` shape instead of
// an `href`) render as a collapsible accordion section, each independently open/closed, with the
// section holding the current page auto-opened.
export default function AdminSidebar({ items, pathname, collapsed, mobileOpen, onCloseMobile }) {
  const isActive = (href) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const [openGroups, setOpenGroups] = useState(() => {
    const initial = new Set();
    for (const item of items) {
      if (item.group && item.items.some((sub) => isActive(sub.href))) {
        initial.add(item.group);
      }
    }
    return initial;
  });

  // Keep whichever group holds the current page open on every navigation, in case it was
  // previously closed (e.g. a shortcut link straight into a collapsed group's page).
  useEffect(() => {
    for (const item of items) {
      if (item.group && item.items.some((sub) => isActive(sub.href))) {
        setOpenGroups((prev) => (prev.has(item.group) ? prev : new Set(prev).add(item.group)));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  function toggleGroup(group) {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(group)) next.delete(group); else next.add(group);
      return next;
    });
  }

  function renderLink(item, { nested = false } = {}) {
    const active = isActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        title={collapsed ? item.label : undefined}
        onClick={onCloseMobile}
        className={`tw:flex tw:items-center tw:gap-3 tw:rounded-md tw:transition-colors ${
          nested ? "tw:px-3 tw:py-1.5 tw:text-sm" : "tw:mx-2 tw:mb-0.5 tw:px-3 tw:py-2 tw:text-sm"
        } ${
          active
            ? "tw:bg-gold tw:text-chocolate tw:font-medium"
            : `tw:hover:bg-admin-white/10 tw:hover:text-admin-white ${nested ? "tw:text-admin-white/70" : "tw:text-admin-white/80"}`
        }`}
      >
        <i className={`${item.icon} tw:flex-shrink-0 ${nested ? "tw:text-sm" : "tw:text-base"}`} />
        {!collapsed && <span className="tw:truncate">{item.label}</span>}
      </Link>
    );
  }

  const content = collapsed
    ? flattenForIcons(items).map((item) => renderLink(item))
    : items.map((item) => {
        if (!item.group) return renderLink(item);

        const open = openGroups.has(item.group);
        const groupActive = item.items.some((sub) => isActive(sub.href));
        return (
          <div key={item.group} className="tw:mx-2 tw:mb-0.5">
            <button
              type="button"
              onClick={() => toggleGroup(item.group)}
              className={`tw:flex tw:w-full tw:cursor-pointer tw:items-center tw:gap-3 tw:rounded-md tw:px-3 tw:py-2 tw:text-sm tw:transition-colors ${
                groupActive && !open
                  ? "tw:text-gold"
                  : "tw:text-admin-white/80 tw:hover:bg-admin-white/10 tw:hover:text-admin-white"
              }`}
            >
              <i className={`${item.icon} tw:flex-shrink-0 tw:text-base`} />
              <span className="tw:flex-1 tw:truncate tw:text-left">{item.group}</span>
              <i
                className="icon-arrow-angle-down tw:flex-shrink-0 tw:text-xs"
                style={{ transition: "transform 0.2s ease", transform: open ? "rotate(180deg)" : "rotate(0deg)" }}
              />
            </button>
            {open && (
              <div className="tw:ml-4 tw:mt-0.5 tw:flex tw:flex-col tw:gap-0.5 tw:border-l tw:border-admin-white/10 tw:pl-2">
                {item.items.map((sub) => renderLink(sub, { nested: true }))}
              </div>
            )}
          </div>
        );
      });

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
        <nav className="tw:flex-1 tw:overflow-y-auto tw:py-3">{content}</nav>
      </aside>
    </>
  );
}
