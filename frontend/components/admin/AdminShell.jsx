"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { adminRequest, clearAdminToken, getAdminEmailFromToken, getAdminToken } from "@/lib/admin/api";
import AdminSidebar from "./AdminSidebar";
import AdminHeader from "./AdminHeader";

// `module` must match a Permission.Module value in RbacConfigurations.cs / AdminPolicies.cs.
// `null` means every signed-in admin can see it (mirrors AdminPolicies.Dashboard - no module
// requirement). An admin whose roles grant none of a section's module never sees that link, and
// the backend still enforces the real 403 if the link were guessed directly.
//
// Entries with an `items` array are collapsible groups (rendered as an accordion in
// AdminSidebar) - only multi-page modules are grouped; single-page modules (Orders, Customers,
// Audit) stay as plain top-level links since collapsing one link has no benefit.
const NAV = [
  { href: "/admin", label: "Dashboard", module: null, icon: "icon-sidebar" },
  { href: "/admin/orders", label: "Orders", module: "Orders", icon: "icon-delivery" },
  {
    group: "Catalog",
    icon: "icon-tag",
    items: [
      { href: "/admin/products", label: "Products", module: "Catalog", icon: "icon-tag" },
      { href: "/admin/noshop-videos", label: "No Shop videos", module: "Catalog", icon: "icon-video" },
      { href: "/admin/noshop-categories", label: "No Shop categories", module: "Catalog", icon: "icon-clip-board" },
    ],
  },
  {
    group: "Inventory",
    icon: "icon-box",
    items: [
      { href: "/admin/inventory", label: "Inventory", module: "Inventory", icon: "icon-box" },
      { href: "/admin/back-in-stock", label: "Back in Stock", module: "Inventory", icon: "icon-return" },
    ],
  },
  {
    group: "Marketing",
    icon: "icon-thunder",
    items: [
      { href: "/admin/marketing-dashboard", label: "Marketing Dashboard", module: "Marketing", icon: "icon-thunder" },
      { href: "/admin/promoters", label: "Promoters", module: "Marketing", icon: "icon-gift" },
      { href: "/admin/promo-codes", label: "Promo Codes", module: "Marketing", icon: "icon-tag1" },
      { href: "/admin/commissions", label: "Commissions", module: "Marketing", icon: "icon-diamond" },
      { href: "/admin/promoter-payments", label: "Promoter Payments", module: "Marketing", icon: "icon-credit-card" },
    ],
  },
  { href: "/admin/customers", label: "Customers", module: "Customers", icon: "icon-user-2" },
  {
    group: "Vendors",
    icon: "icon-shield",
    items: [
      { href: "/admin/vendors", label: "Vendors", module: "Vendors", icon: "icon-shield" },
      { href: "/admin/vendor-submissions", label: "Vendor Submissions", module: "Vendors", icon: "icon-clip-board" },
    ],
  },
  {
    group: "Admin & Roles",
    icon: "icon-user",
    items: [
      { href: "/admin/users", label: "Admin Users", module: "Rbac", icon: "icon-user" },
      { href: "/admin/roles", label: "Roles", module: "Rbac", icon: "icon-check-circle" },
    ],
  },
  {
    group: "Wallet",
    icon: "icon-star",
    items: [
      { href: "/admin/wallets", label: "Customer Wallets", module: "Wallet", icon: "icon-star" },
      { href: "/admin/wallet-settings", label: "Wallet Settings", module: "Wallet", icon: "icon-filter" },
    ],
  },
  { href: "/admin/audit", label: "Audit log", module: "Audit", icon: "icon-note" },
  { href: "/admin/security", label: "Security", module: null, icon: "icon-shield" },
];

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [modules, setModules] = useState(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const isLogin = pathname === "/admin/login";

  useEffect(() => {
    if (!isLogin && !getAdminToken()) {
      router.replace("/admin/login");
      return;
    }
    setReady(true);
  }, [isLogin, pathname, router]);

  useEffect(() => {
    if (!ready || isLogin) return;
    adminRequest("/me/permissions")
      .then((data) => setModules(data.modules))
      .catch(() => setModules([]));
  }, [ready, isLogin]);

  // A new page from the sidebar should close the mobile drawer, not leave it hanging open behind
  // the content.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  if (isLogin) {
    return children;
  }

  if (!ready) {
    return null;
  }

  function signOut() {
    clearAdminToken();
    router.replace("/admin/login");
  }

  // Until the permission set has loaded, show every link rather than flashing an empty nav -
  // any unauthorized click still gets a real 403 from the backend. For a group, each child is
  // filtered individually and the group itself is dropped if that leaves it empty.
  const visibleNav =
    modules === null
      ? NAV
      : NAV.map((item) => {
          if (item.group) {
            const visibleItems = item.items.filter((sub) => !sub.module || modules.includes(sub.module));
            return visibleItems.length > 0 ? { ...item, items: visibleItems } : null;
          }
          return !item.module || modules.includes(item.module) ? item : null;
        }).filter(Boolean);

  return (
    <div className="admin-root">
      <AdminSidebar
        items={visibleNav}
        pathname={pathname}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className={`tw:flex tw:min-h-screen tw:flex-col tw:transition-[padding] tw:duration-200 ${collapsed ? "tw:lg:pl-16" : "tw:lg:pl-64"}`}>
        <AdminHeader
          onToggleMobile={() => setMobileOpen((v) => !v)}
          onToggleCollapsed={() => setCollapsed((v) => !v)}
          adminEmail={getAdminEmailFromToken()}
          onSignOut={signOut}
        />
        <main className="tw:flex-1 tw:p-4 tw:lg:p-6">{children}</main>
      </div>
    </div>
  );
}
