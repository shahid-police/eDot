"use client";
import { accountLinks } from "@/data/menu";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React from "react";
import { logout } from "@/lib/api/auth";

export default function AccountSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const signOut = async (event) => {
    event.preventDefault();
    await logout();
    // logout() only clears session state in memory - without this, a customer on an
    // account sub-page (wallet, orders, addresses) sees no visible change at all, since
    // those pages don't react to the session going away. Sending them home both confirms
    // the sign-out visibly and avoids every account page having to guard against a
    // suddenly-unauthenticated session on its own.
    router.push("/");
  };

  return (
    <>
      {accountLinks.map((link, index) => {
        const className = `link-account${
          link.href.split("/")[1] == pathname.split("/")[1] ? " active" : ""
        }`;
        if (link.text === "Log Out") {
          return (
            <li key={index}>
              <a href="#" className={className} onClick={signOut}>
                <span className="text">{link.text}</span>
              </a>
            </li>
          );
        }
        return (
          <li key={index}>
            <Link href={link.href} className={className}>
              <span className="text">{link.text}</span>
            </Link>
          </li>
        );
      })}
    </>
  );
}
