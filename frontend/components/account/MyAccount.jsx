"use client";
import React, { useEffect, useState } from "react";
import CountdownTimer from "../common/Countdown";
import Link from "next/link";
import { useSession } from "@/lib/auth/session";
import { logout } from "@/lib/api/auth";
import { getOrders } from "@/lib/api/orders";
import { getWallet } from "@/lib/api/wallet";
import { formatPrice } from "@/lib/format/price";

// Buckets the real OrderStatus values into the 4 broad stages the spec's dashboard cards ask
// for - Cancelled/Returned/Refunded still count toward Total but don't belong in any stage.
const STAGE_BY_STATUS = {
  Pending: "pending",
  Confirmed: "pending",
  Processing: "processing",
  Packed: "processing",
  Shipped: "dispatched",
  OutForDelivery: "dispatched",
  Delivered: "delivered",
};

export default function MyAccount() {
  const session = useSession();
  const customer = session?.customer;
  const fullName = customer ? `${customer.firstName} ${customer.lastName}` : "";

  const [orders, setOrders] = useState(null);
  const [wallet, setWallet] = useState(null);

  useEffect(() => {
    if (!session) {
      setOrders(null);
      setWallet(null);
      return;
    }
    getOrders().then(setOrders).catch(() => setOrders([]));
    getWallet().then(setWallet).catch(() => setWallet(null));
  }, [session]);

  const counts = (orders ?? []).reduce(
    (acc, o) => {
      acc.total += 1;
      const stage = STAGE_BY_STATUS[o.status];
      if (stage) acc[stage] += 1;
      return acc;
    },
    { total: 0, pending: 0, processing: 0, dispatched: 0, delivered: 0 }
  );

  return (
    <div className="my-acount-content account-dashboard">
      <div className="heading">
        <p className="hello-name">
          <span className="hello fw-normal h4">Hello</span>{" "}
          {customer ? fullName.toUpperCase() : "GUEST"}!{" "}
          {customer ? (
            <>
              <span>
                (not <span className="name text-main">{fullName}</span>?{" "}
              </span>
              <a
                href="#"
                className="link text-body"
                onClick={(e) => {
                  e.preventDefault();
                  logout();
                }}
              >
                Log Out
              </a>
              <span>)</span>
            </>
          ) : (
            <span>
              Please{" "}
              <a href="#log" data-bs-toggle="modal" className="link text-body">
                log in
              </a>{" "}
              to see your account.
            </span>
          )}
        </p>
      </div>

      {customer && (
        <div className="row g-3 mb-4">
          {[
            ["Total Orders", counts.total],
            ["Pending", counts.pending],
            ["Processing", counts.processing],
            ["Dispatched", counts.dispatched],
            ["Delivered", counts.delivered],
            ["Wallet Credit", wallet ? formatPrice(wallet.availableBalance) : "..."],
          ].map(([label, value]) => (
            <div className="col-6 col-md-4 col-lg-2" key={label}>
              <div className="border rounded p-3 text-center h-100">
                <div className="fs-5 fw-semibold">{value}</div>
                <div className="text-muted small">{label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="notice">
        Today is a great day to check your account page. You can check{" "}
        <Link
          href={`/account-orders`}
          className="text-primary text-decoration-underline"
        >
          your last orders
        </Link>
        {", your "}
        <Link
          href={`/account-wallet`}
          className="text-primary text-decoration-underline"
        >
          wallet
        </Link>{" "}
        or have a look to{" "}
        <Link
          href={`/wishlist`}
          className="text-primary text-decoration-underline"
        >
          your wishlist
        </Link>{" "}
        . Or maybe you can start to shop{" "}
        <Link
          href={`/shop-default`}
          className="text-primary text-decoration-underline"
        >
          our latest offers
        </Link>
        ?
      </p>
      <ul className="box-check-list">
        <li>
          <Link href={`/account-orders`} className="box-check">
            <span className="icon">
              <i className="icon-dou-bag" />
            </span>
            <div className="text">
              <h4 className="link name-type">
                Orders
                <span className="count-number">{counts.total}</span>
              </h4>
              <p className="sub-type">Check the history of all your orders</p>
            </div>
          </Link>
        </li>
        <li>
          <Link href={`/account-wallet`} className="box-check">
            <span className="icon">
              <i className="icon-credit-card" />
            </span>
            <div className="text">
              <h4 className="link name-type">
                Wallet
                <span className="count-number">{wallet ? formatPrice(wallet.availableBalance) : "-"}</span>
              </h4>
              <p className="sub-type">View your balance and reward history</p>
            </div>
          </Link>
        </li>
      </ul>
      <div className="banner_V02 hover-img flex-wrap-reverse">
        <div className="bn-content bg-linear-golden-cream-2">
          <h6 className="caption text-caption text-uppercase">
            discount code: vemus20off
          </h6>
          <h2 className="title font-2 fw-normal">
            <span className="fst-italic">Unveil</span> Your Sparkle
          </h2>
          <p className="sub-title">
            Enjoy exclusive deals and limited-time offers—your moment to shine
            is now!
          </p>
          <Link href={`/shop-default`} className="tf-btn type-large">
            Shop Now
            <i className="icon-arrow-right-2 fs-24" />
          </Link>
        </div>
        <div className="bn-image img-style">
          <img
            src="images/banner/banner-1.jpg"
            data-=""
            alt=""
            className="lazyload"
            width={1914}
            height={1436}
          />
        </div>
      </div>
      <div className="banner_countdown-v3">
        <div className="bn_content">
          <p className="text-top text-caption fw-medium">DON’T MISS OUT!</p>
          <h2 className="title font-2">
            <span className="fst-italic">Limited</span> Time Deal
          </h2>
          <p className="sub-title">
            Score exclusive discounts on our top styles! Hurry – these offers
            won’t last long.
          </p>
          <Link
            href={`/shop-default`}
            className="tf-btn text-uppercase type-large"
          >
            SHOP COLLECTION
            <i className="icon-arrow-right-3 fs-24" />
          </Link>
        </div>
        <div className="countdown-V04">
          <div className="js-countdown cd-custom">
            <CountdownTimer style={7} />
          </div>
        </div>
      </div>
    </div>
  );
}
