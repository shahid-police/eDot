"use client";

import Link from "next/link";
import Image from "next/image";
import ProgressBarComponent from "../common/Progressbar";
import { useServerCart } from "@/lib/cart/useServerCart";
import { formatPrice } from "@/lib/format/price";
// Matches the backend's default Checkout:FreeShippingThreshold (appsettings.json / CheckoutOptions.cs).
const FREE_SHIPPING_THRESHOLD = 10000;

export default function ShoppingCart() {
  const { cart, items, busy, change, clear } = useServerCart("shoppingCart");

  const subtotal = cart?.subtotal ?? 0;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <div
      className="offcanvas offcanvas-end popup-shopping-cart"
      id="shoppingCart"
    >
      <div className="canvas-wrapper">
        <div className="canvas-header">
          <h3 className="title fw-normal text-uppercase">shopping cart</h3>
          <span
            className="icon-close link icon-close-popup"
            data-bs-dismiss="offcanvas"
          />
        </div>
        <div className="wrap list-file-delete">
          <div className="tf-mini-cart-threshold">
            <h6 className="text fw-normal text-uppercase">
              {remainingForFreeShipping > 0 ? (
                <>
                  Spend <span className="fw-medium">{formatPrice(remainingForFreeShipping)}</span> more to get{" "}
                  <span className="fw-medium">Free Shipping</span>
                </>
              ) : (
                <span className="fw-medium">You&apos;re eligible for Free Shipping!</span>
              )}
            </h6>
            <div className="tf-progress-bar tf-progress-ship">
              <ProgressBarComponent max={freeShippingProgress}>
                <i className="icon icon-delivery" />
              </ProgressBarComponent>
            </div>
            <div className="tf-number-count">
              <p className="text-uppercase">
                <span className="prd-count">{items.length}</span>{" "}
                products
              </p>
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  clear();
                }}
                className="tf-btn-line style-line-2 clear-file-delete"
              >
                <span className="text-caption"> Empty cart </span>
              </a>
            </div>
          </div>
          <div className="tf-mini-cart-wrap">
            <div className="tf-mini-cart-main">
              <div className="tf-mini-cart-sroll">
                <ul className="tf-mini-cart-items">
                  {!items.length ? (
                    <>
                      <div>Your Cart is Empty</div>
                      <Link
                        href={`/shop-default`}
                        className="tf-btn w-100 style-2"
                      >
                        <span className="fw-medium"> Explore Products </span>
                      </Link>
                    </>
                  ) : (
                    ""
                  )}
                  {items.map((item) => (
                    <li key={item.id} className="tf-mini-cart-item file-delete">
                      <div className="tf-mini-cart-image">
                        {item.imageUrl && (
                          <img alt={item.productName} width={714} height={900} src={item.imageUrl} />
                        )}
                      </div>
                      <div className="tf-mini-cart-info">
                        <Link
                          href={`/product-default/${item.productSlug}`}
                          className="prd-name link"
                        >
                          {item.productName}
                        </Link>
                        {item.variantName && (
                          <p className="type-select text-main-4">{item.variantName}</p>
                        )}
                        <div className="prd-quantity">
                          <p className="text-caption">Qty:</p>
                          <div className="wg-quantity style-2">
                            <button
                              className="btn-quantity minus-quantity"
                              disabled={busy || item.quantity <= 1}
                              onClick={() => change(item.id, item.quantity - 1)}
                            >
                              <i className="icon-minus" />
                            </button>
                            <input
                              className="quantity-product"
                              type="text"
                              name="number"
                              readOnly
                              value={item.quantity}
                            />
                            <button
                              className="btn-quantity plus-quantity"
                              disabled={busy || item.quantity >= 99}
                              onClick={() => change(item.id, item.quantity + 1)}
                            >
                              <i className="icon-plus" />
                            </button>
                          </div>
                        </div>
                        {!item.isAvailable && (
                          <p className="text-danger text-caption">Only {item.availableQuantity} left</p>
                        )}
                        <a
                          href="#"
                          className="tf-btn-line style-line-2 remove"
                          onClick={(e) => {
                            e.preventDefault();
                            change(item.id, null);
                          }}
                        >
                          <span className="text-caption"> Remove </span>
                        </a>
                      </div>
                      <p className="tf-mini-card-price h6 fw-normal">
                        {formatPrice(item.lineTotal)}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="tf-mini-cart-bottom">
              <div className="tf-mini-cart-bottom-wrap">
                <div className="tf-cart-totals-discounts">
                  <h6 className="tf-cart-total-text fw-normal text-uppercase">
                    total:
                  </h6>
                  <div className="tf-totals-total-value h6 fw-normal">
                    {(cart?.subtotal ?? 0).toFixed(2)}
                  </div>
                </div>
                <div className="tf-mini-cart-view-checkout">
                  <Link href={`/shop-cart`} className="tf-btn w-100 style-2">
                    <span className="fw-medium"> GO TO CART </span>
                  </Link>
                  <Link
                    href={`/checkout`}
                    className="tf-btn btn-fill animate-btn w-100"
                  >
                    <span className="fw-medium"> CHECKOUT </span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
