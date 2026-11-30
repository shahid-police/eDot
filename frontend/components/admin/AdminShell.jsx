"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { adminRequest, clearAdminToken, getAdminToken } from "@/lib/admin/api";

// `module` must match a Permission.Module value in RbacConfigurations.cs / AdminPolicies.cs.
// `null` means every signed-in admin can see it (mirrors AdminPolicies.Dashboard - no module
// requirement). An admin whose roles grant none of a section's module never sees that link, and
// the backend still enforces the real 403 if the link were guessed directly.
const NAV = [
  { href: "/admin", label: "Dashboard", module: null },
  { href: "/admin/orders", label: "Orders", module: "Orders" },
  { href: "/admin/products", label: "Products", module: "Catalog" },
  { href: "/admin/noshop-videos", label: "No Shop videos", module: "Catalog" },
  { href: "/admin/noshop-categories", label: "No Shop categories", module: "Catalog" },
  { href: "/admin/inventory", label: "Inventory", module: "Inventory" },
  { href: "/admin/back-in-stock", label: "Back in Stock", module: "Inventory" },
  { href: "/admin/marketing-dashboard", label: "Marketing Dashboard", module: "Marketing" },
  { href: "/admin/promoters", label: "Promoters", module: "Marketing" },
  { href: "/admin/promo-codes", label: "Promo Codes", module: "Marketing" },
  { href: "/admin/commissions", label: "Commissions", module: "Marketing" },
  { href: "/admin/promoter-payments", label: "Promoter Payments", module: "Marketing" },
  { href: "/admin/customers", label: "Customers", module: "Customers" },
  { href: "/admin/vendors", label: "Vendors", module: "Vendors" },
  { href: "/admin/vendor-submissions", label: "Vendor Submissions", module: "Vendors" },
  { href: "/admin/users", label: "Admin Users", module: "Rbac" },
  { href: "/admin/roles", label: "Roles", module: "Rbac" },
  { href: "/admin/wallets", label: "Customer Wallets", module: "Wallet" },
  { href: "/admin/wallet-settings", label: "Wallet Settings", module: "Wallet" },
  { href: "/admin/audit", label: "Audit log", module: "Audit" },
  { href: "/admin/security", label: "Security", module: null },
];

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [modules, setModules] = useState(null);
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
  // any unauthorized click still gets a real 403 from the backend.
  const visibleNav = modules === null ? NAV : NAV.filter((item) => !item.module || modules.includes(item.module));

  return (
    <div className="container-fluid py-3 px-3 px-lg-4 admin-shell">
      <nav className="d-flex flex-wrap align-items-center gap-3 border-bottom pb-3 mb-4">
        <strong className="me-2">E. Admin</strong>
        {visibleNav.map((item) => {
          const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href} className={`btn btn-sm ${active ? "btn-dark" : "btn-outline-dark"}`}>
              {item.label}
            </Link>
          );
        })}
        <button type="button" className="btn btn-sm btn-outline-secondary ms-auto" onClick={signOut}>
          Sign out
        </button>
      </nav>
      {children}
    </div>
  );
}
