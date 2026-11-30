import React from "react";
import Image from "next/image";
import Link from "next/link";
import AccountMenuIcon from "@/components/headers/AccountMenuIcon";
export default function Toolbar() {
  return (
    <div className="tf-toolbar-bottom">
      <div className="toolbar-item">
        <Link href={`/shop-default`}>
          <span className="toolbar-icon">
            <i className="icon icon-menu-home" />
          </span>
          <span className="toolbar-label">Shop</span>
        </Link>
      </div>
      <div className="toolbar-item">
        <Link href={`/no-shop`}>
          <span className="toolbar-icon">
            <span className="icon-crossed">
              <i className="icon icon-shop-cart" />
            </span>
          </span>
          <span className="toolbar-label">No Shop</span>
        </Link>
      </div>
      <div className="toolbar-item toolbar-item-logo">
        <Link href={`/`}>
          <span className="logo-shine d-inline-block">
            <Image
              alt="E."
              src="/images/logo/logo-transparent.png"
              width={495}
              height={383}
              style={{ width: "62px", height: "auto" }}
            />
          </span>
        </Link>
      </div>
      <div className="toolbar-item">
        <Link href={`/wishlist`}>
          <span className="toolbar-icon">
            <i className="icon icon-hearth-3" />
            <span className="toolbar-count">0</span>
          </span>
          <span className="toolbar-label">Wishlist</span>
        </Link>
      </div>
      <div className="toolbar-item">
        <AccountMenuIcon>
          <span className="toolbar-icon">
            <i className="icon icon-user" />
          </span>
          <span className="toolbar-label">Account</span>
        </AccountMenuIcon>
      </div>
      <div className="toolbar-item">
        <Link href={`/shop-cart`}>
          <span className="toolbar-icon">
            <i className="icon icon-cart-2" />
            <span className="toolbar-count">0</span>
          </span>
          <span className="toolbar-label">Cart</span>
        </Link>
      </div>
    </div>
  );
}
