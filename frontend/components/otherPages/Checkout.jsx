"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCart } from "@/lib/api/cart";
import { applyPromoCode, getCheckoutSummary, placeOrder, removePromoCode } from "@/lib/api/checkout";
import { getAddresses } from "@/lib/api/customers";
import { logout } from "@/lib/api/auth";
import { useSession } from "@/lib/auth/session";
import { formatPrice } from "@/lib/format/price";
import { openModal } from "@/lib/ui/modal";

const NEW_ADDRESS = "new";
const EMPTY_ADDRESS = {
  fullName: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  province: "",
  postalCode: "",
};

const money = (value) => `${formatPrice(value)}`;

export default function Checkout() {
  const router = useRouter();
  const session = useSession();
  const [items, setItems] = useState(null);
  const [summary, setSummary] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(NEW_ADDRESS);
  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [email, setEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("BankTransfer");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [promoError, setPromoError] = useState("");
  const [promoBusy, setPromoBusy] = useState(false);
  const [useWallet, setUseWallet] = useState(false);
  const [walletAmount, setWalletAmount] = useState("");

  useEffect(() => {
    Promise.all([getCart(), getCheckoutSummary()])
      .then(([cart, checkout]) => {
        setItems(cart.items);
        setSummary(checkout);
      })
      .catch((err) => setError(err.message || "We could not load your checkout."));
  }, [session]);

  useEffect(() => {
    if (!session) {
      setAddresses([]);
      return;
    }
    setEmail(session.customer.email);
    getAddresses()
      .then((list) => {
        setAddresses(list);
        const preferred = list.find((item) => item.isDefaultShipping) ?? list[0];
        setSelectedAddress(preferred ? String(preferred.id) : NEW_ADDRESS);
      })
      .catch(() => setAddresses([]));
  }, [session]);

  const updateAddress = (field) => (event) =>
    setAddress((current) => ({ ...current, [field]: event.target.value }));

  const submitPromoCode = async (event) => {
    event.preventDefault();
    setPromoError("");
    setPromoBusy(true);
    try {
      const updated = await applyPromoCode(promoInput.trim());
      setSummary(updated);
      setPromoInput("");
    } catch (err) {
      setPromoError(err.message || "That promo code couldn't be applied.");
    } finally {
      setPromoBusy(false);
    }
  };

  const clearPromoCode = async () => {
    setPromoError("");
    setPromoBusy(true);
    try {
      setSummary(await removePromoCode());
    } catch (err) {
      setPromoError(err.message || "Could not remove the promo code.");
    } finally {
      setPromoBusy(false);
    }
  };

  const maxRedeemable = session ? Math.min(summary?.walletBalance ?? 0, summary?.grandTotal ?? 0) : 0;
  const redeemAmount = useWallet ? Math.min(Number(walletAmount) || 0, maxRedeemable) : 0;
  const estimatedTotal = Math.max(0, (summary?.grandTotal ?? 0) - redeemAmount);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const payload = {
      email: session ? undefined : email,
      paymentMethod,
      notes: notes.trim() || undefined,
      walletRedemptionAmount: redeemAmount > 0 ? redeemAmount : undefined,
      ...(selectedAddress === NEW_ADDRESS
        ? { shippingAddress: address }
        : { shippingAddressId: Number(selectedAddress) }),
    };
    try {
      const order = await placeOrder(payload);
      router.push(`/thank-you?order=${encodeURIComponent(order.orderNumber)}`);
    } catch (err) {
      setError(err.message || "We could not place your order. Please try again.");
      setSubmitting(false);
    }
  };

  if (items === null) {
    return (
      <section className="flat-spacing">
        <div className="container">
          <p>{error || "Loading your checkout..."}</p>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="flat-spacing">
        <div className="container text-center">
          <p>Your cart is empty.</p>
          <Link href="/shop-default" className="tf-btn btn-fill animate-btn">
            Explore products
          </Link>
        </div>
      </section>
    );
  }

  const addressFields = [
    ["fullName", "Full name *", "text", "name", true],
    ["phone", "Mobile number *", "tel", "tel", true],
    ["addressLine1", "Address *", "text", "address-line1", true],
    ["addressLine2", "Apartment, building (optional)", "text", "address-line2", false],
    ["city", "City *", "text", "address-level2", true],
    ["province", "Province *", "text", "address-level1", true],
    ["postalCode", "Postal code", "text", "postal-code", false],
  ];

  return (
    <section className="flat-spacing">
      <div className="container">
        <div className="row">
          <div className="col-lg-7">
            <form onSubmit={submit} className="form-checkout">
              {session && (
                <div className="border rounded p-3 mb-3">
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <span>
                      Signed in as <strong>{session.customer.firstName} {session.customer.lastName}</strong>{" "}
                      <span className="text-muted">({session.customer.email})</span>
                    </span>
                    <button type="button" className="tf-btn-line" onClick={() => logout()}>
                      Not you? Sign out
                    </button>
                  </div>
                  {summary?.walletRewardPreview > 0 && (
                    <div className="mt-2 pt-2 border-top small" style={{ color: "#AE873E" }}>
                      You&apos;re just one order away from a{" "}
                      <strong>{summary.walletRewardPercentage}% Wallet credit ({money(summary.walletRewardPreview)})</strong> on this purchase.
                    </div>
                  )}
                </div>
              )}
              {!session && (
                <>
                  {summary?.walletRewardPreview > 0 && (
                    <div className="wallet-incentive-banner d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
                      <style jsx>{`
                        .wallet-incentive-banner {
                          position: relative;
                          overflow: hidden;
                          padding: 18px 20px;
                          border-radius: 10px;
                          border: 1px solid rgba(174, 135, 62, 0.45);
                          background: linear-gradient(135deg, #fffaf0 0%, #fbe9c6 45%, #f3d794 100%);
                          box-shadow: 0 4px 18px rgba(174, 135, 62, 0.2);
                          animation: wallet-glow 2.6s ease-in-out infinite;
                        }
                        .wallet-incentive-banner::before {
                          content: "";
                          position: absolute;
                          top: 0;
                          left: -60%;
                          width: 45%;
                          height: 100%;
                          background: linear-gradient(115deg, transparent, rgba(255, 255, 255, 0.85), transparent);
                          transform: skewX(-20deg);
                          animation: wallet-shimmer 3.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
                        }
                        .wallet-incentive-text {
                          position: relative;
                          z-index: 1;
                        }
                        .wallet-incentive-amount {
                          color: var(--primary);
                          text-shadow: 0 0 14px rgba(174, 135, 62, 0.35);
                        }
                        .wallet-incentive-icon {
                          flex-shrink: 0;
                          animation: wallet-twinkle 2.6s ease-in-out infinite;
                        }
                        .wallet-incentive-actions {
                          position: relative;
                          z-index: 1;
                        }
                        @keyframes wallet-shimmer {
                          0% { left: -60%; }
                          35% { left: 130%; }
                          100% { left: 130%; }
                        }
                        @keyframes wallet-glow {
                          0%, 100% { box-shadow: 0 4px 18px rgba(174, 135, 62, 0.2); }
                          50% { box-shadow: 0 4px 28px rgba(174, 135, 62, 0.4); }
                        }
                        @keyframes wallet-twinkle {
                          0%, 100% { opacity: 1; transform: scale(1) rotate(0deg); }
                          50% { opacity: 0.6; transform: scale(0.85) rotate(-8deg); }
                        }
                        @media (prefers-reduced-motion: reduce) {
                          .wallet-incentive-banner,
                          .wallet-incentive-banner::before,
                          .wallet-incentive-icon {
                            animation: none !important;
                          }
                        }
                      `}</style>
                      <span className="wallet-incentive-text d-flex align-items-center gap-2">
                        <svg className="wallet-incentive-icon" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
                          <path d="M12 2.5l2.6 5.6 6.1.6-4.6 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6-4.6-4.1 6.1-.6z" fill="var(--primary)" fillOpacity="0.15" />
                        </svg>
                        <span>
                          <strong>Create an account and earn</strong>{" "}
                          <strong className="wallet-incentive-amount">{money(summary.walletRewardPreview)} back</strong>{" "}
                          <span className="fw-medium">({summary.walletRewardPercentage}% wallet credit)</span> on this order. You can keep checking out as a guest instead.
                        </span>
                      </span>
                      <div className="wallet-incentive-actions d-flex gap-2">
                        <button type="button" className="tf-btn btn-fill-2 animate-btn" onClick={() => openModal("register")}>
                          Create account
                        </button>
                        <button type="button" className="tf-btn btn-out-line" onClick={() => openModal("log")}>
                          Sign in
                        </button>
                      </div>
                    </div>
                  )}
                  <fieldset className="tf-field">
                    <input
                      className="tf-input"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                    <label className="tf-lable">Email *</label>
                  </fieldset>
                </>
              )}

              <h4 className="checkout-title mt-4">Shipping address</h4>
              {addresses.length > 0 && (
                <fieldset className="tf-field">
                  <select
                    className="tf-input"
                    value={selectedAddress}
                    onChange={(e) => setSelectedAddress(e.target.value)}
                  >
                    {addresses.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label ? `${item.label}: ` : ""}
                        {item.fullName}, {item.addressLine1}, {item.city}
                      </option>
                    ))}
                    <option value={NEW_ADDRESS}>Use a new address</option>
                  </select>
                  <label className="tf-lable">Deliver to</label>
                </fieldset>
              )}

              {selectedAddress === NEW_ADDRESS &&
                addressFields.map(([field, label, type, autoComplete, required]) => (
                  <fieldset key={field} className="tf-field">
                    <input
                      className="tf-input"
                      type={type}
                      autoComplete={autoComplete}
                      value={address[field]}
                      onChange={updateAddress(field)}
                      required={required}
                    />
                    <label className="tf-lable">{label}</label>
                  </fieldset>
                ))}

              <h4 className="checkout-title mt-4">Payment</h4>
              {/* Cash on delivery temporarily hidden - re-enable by restoring this radio and
                  resetting the default paymentMethod state above if it's turned back on. */}
              <div className="checkbox-wrap">
                <input
                  id="pay-bank"
                  type="radio"
                  name="payment"
                  checked={paymentMethod === "BankTransfer"}
                  onChange={() => setPaymentMethod("BankTransfer")}
                />
                <label htmlFor="pay-bank">Bank transfer</label>
              </div>

              <fieldset className="tf-field mt-4">
                <textarea
                  className="tf-input"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
                <label className="tf-lable">Order notes (optional)</label>
              </fieldset>

              {error && <p className="text-danger">{error}</p>}
              <button
                type="submit"
                className="tf-btn btn-fill animate-btn w-100 mt-3"
                disabled={submitting}
              >
                {submitting ? "PLACING ORDER..." : "PLACE ORDER"}
              </button>
            </form>
          </div>

          <div className="col-lg-5">
            <div className="tf-page-cart-sidebar">
              <h4 className="checkout-title">YOUR CART</h4>
              <ul className="list-order-product">
                {items.map((item) => (
                  <li key={item.id} className="order-item">
                    <div className="content">
                      <div className="info">
                        <p className="name">{item.productName}</p>
                        {item.variantName && <span className="variant">{item.variantName}</span>}
                        <span className="quantity"> × {item.quantity}</span>
                      </div>
                    </div>
                    <h6 className="price">{money(item.lineTotal)}</h6>
                  </li>
                ))}
              </ul>
              <span className="br-line" />

              <div className="mb-3">
                <p className="mb-2 fw-medium">Have a Promo Code?</p>
                {summary?.appliedPromoCode ? (
                  <div className="d-flex align-items-center justify-content-between">
                    <span>
                      Code <strong>{summary.appliedPromoCode}</strong> applied
                    </span>
                    <button type="button" className="tf-btn btn-sm" onClick={clearPromoCode} disabled={promoBusy}>
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={submitPromoCode} className="d-flex gap-2">
                    <input
                      className="form-control"
                      placeholder="Enter your 6-digit code"
                      maxLength={6}
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                    />
                    <button type="submit" className="tf-btn btn-fill animate-btn" disabled={promoBusy || promoInput.trim().length !== 6}>
                      Apply Code
                    </button>
                  </form>
                )}
                {promoError && <p className="text-danger mt-1 mb-0">{promoError}</p>}
              </div>

              {session && maxRedeemable > 0 && (
                <div className="mb-3">
                  <div className="checkbox-wrap">
                    <input
                      id="use-wallet"
                      type="checkbox"
                      checked={useWallet}
                      onChange={(e) => {
                        setUseWallet(e.target.checked);
                        if (e.target.checked) setWalletAmount(String(maxRedeemable));
                      }}
                    />
                    <label htmlFor="use-wallet">
                      Use wallet credit (available: {money(summary.walletBalance)})
                    </label>
                  </div>
                  {useWallet && (
                    <div className="mt-2">
                      <div className="d-flex justify-content-between align-items-baseline mb-1">
                        <label htmlFor="wallet-amount" className="text-caption">Amount to redeem</label>
                        <span className="text-caption">Max {money(maxRedeemable)}</span>
                      </div>
                      <input
                        id="wallet-amount"
                        className="tf-input"
                        type="number"
                        min={0}
                        max={maxRedeemable}
                        step="0.01"
                        value={walletAmount}
                        onChange={(e) => setWalletAmount(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              )}

              <span className="br-line" />
              <ul className="list-total">
                <li className="total-item">
                  <span>SUBTOTAL:</span>
                  <span>{money(summary?.subtotal ?? 0)}</span>
                </li>
                <li className="total-item">
                  <span>SHIPPING:</span>
                  <span>
                    {summary?.shippingTotal === 0 ? "Free" : money(summary?.shippingTotal ?? 0)}
                  </span>
                </li>
                <li className="total-item">
                  <span>TAX:</span>
                  <span>{money(summary?.taxTotal ?? 0)}</span>
                </li>
                {summary?.promoCodeDiscountAmount > 0 && (
                  <li className="total-item">
                    <span>PROMO DISCOUNT:</span>
                    <span>-{money(summary.promoCodeDiscountAmount)}</span>
                  </li>
                )}
                {redeemAmount > 0 && (
                  <li className="total-item">
                    <span>WALLET CREDIT:</span>
                    <span>-{money(redeemAmount)}</span>
                  </li>
                )}
              </ul>
              <span className="br-line" />
              <h4 className="last-total d-flex justify-content-between">
                <span>TOTAL:</span>
                <span className="total-price-order">{money(estimatedTotal)}</span>
              </h4>
              {summary && summary.subtotal < summary.freeShippingThreshold && (
                <p className="text-caption">
                  Free shipping on orders of {money(summary.freeShippingThreshold)} or more.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
