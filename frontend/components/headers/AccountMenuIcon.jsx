"use client";
import Link from "next/link";
import { useSession } from "@/lib/auth/session";

// The only account/login entry point in the whole site's global nav lives here - Header2 (used
// on every page) and the mobile Toolbar both render this. Signed-in customers go straight to
// their dashboard; guests open the existing login modal (#log) in place, same trigger pattern
// already used by MyAccount.jsx's "please log in" link.
// `children`, when given, fully replaces the default bare icon - lets callers match whatever
// inner markup their icon row expects (Header2's icons are bare <i>, the mobile toolbar wraps
// its icons in a .toolbar-icon span plus a .toolbar-label).
export default function AccountMenuIcon({ className = "nav-icon-item text-primary link", children }) {
  const session = useSession();
  const content = children ?? <i className="icon icon-user" />;

  if (session) {
    return (
      <Link href="/account-page" className={className} title="My account">
        {content}
      </Link>
    );
  }

  return (
    <a href="#log" data-bs-toggle="modal" className={className} title="Sign in or create account">
      {content}
    </a>
  );
}
