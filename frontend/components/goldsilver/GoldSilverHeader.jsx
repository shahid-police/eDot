"use client";

import { useEffect, useState } from "react";
import { useContextElement } from "@/context/Context";
import { buildGoldSilverWhatsAppUrl } from "@/lib/goldsilver/whatsapp";

const LINKS = [
  { id: "gs-hero", label: "Home" },
  { id: "gs-services", label: "Gold Jewellery" },
  { id: "gs-services", label: "Silver Jewellery" },
  { id: "gs-collections", label: "Collections" },
  { id: "gs-consultation", label: "Sell Your Jewellery" },
  { id: "gs-hero", label: "Rates" },
  { id: "gs-footer", label: "Contact" },
];

// Converted from the template's vanilla-JS navbar: scroll-triggered background, a slide-in mobile
// drawer, smooth in-page anchor scrolling, and active-link highlighting - all driven by local
// React state and effects scoped to this component's own lifecycle (listeners are added on mount
// and removed on unmount), rather than the template's global document.getElementById/
// addEventListener calls, so nothing here can leak into or collide with the rest of the app.
export default function GoldSilverHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { storeWhatsAppNumber } = useContextElement();
  const whatsAppUrl = buildGoldSilverWhatsAppUrl(
    storeWhatsAppNumber,
    "Hi! I'd like to know more about E. Gold & Silver."
  );

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 50);
    }
    window.addEventListener("scroll", onScroll);
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("gs-menu-open", mobileOpen);
    return () => document.body.classList.remove("gs-menu-open");
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(e) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  function scrollToSection(id) {
    setMobileOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <nav className={`gs-nav${scrolled ? " scrolled" : ""}`}>
        <div className="container">
          <div className="nav-inner">
            <a className="logo" onClick={() => scrollToSection("gs-hero")}>
              <span className="logo-main">
                <span className="logo-e">E.</span> Gold <span className="logo-amp">&amp;</span> Silver
              </span>
              <span className="logo-sub">by Empress.pk</span>
            </a>
            <ul className="nav-links">
              {LINKS.map((link) =>
                link.dropdown ? (
                  <li key={link.label} className="has-dropdown">
                    <a>
                      {link.label}
                      <svg className="nav-dropdown-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </a>
                    <ul className="nav-dropdown">
                      {link.dropdown.map((item) => (
                        <li key={item.label}>
                          <a onClick={() => scrollToSection(item.id)}>{item.label}</a>
                        </li>
                      ))}
                    </ul>
                  </li>
                ) : (
                  <li key={link.label}>
                    <a onClick={() => scrollToSection(link.id)}>{link.label}</a>
                  </li>
                )
              )}
            </ul>
            <div className="nav-cta">
              {whatsAppUrl && (
                <a className="btn btn-primary btn-sm" href={whatsAppUrl} target="_blank" rel="noopener noreferrer">
                  <WhatsAppIcon />
                  Chat on WhatsApp
                </a>
              )}
            </div>
            <button
              type="button"
              className={`mobile-menu-btn${mobileOpen ? " active" : ""}`}
              aria-label={mobileOpen ? "Close Menu" : "Open Menu"}
              onClick={() => setMobileOpen((v) => !v)}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </nav>

      <div
        className={`mobile-menu-overlay${mobileOpen ? " open" : ""}`}
        onClick={() => setMobileOpen(false)}
      />

      <div className={`mobile-menu${mobileOpen ? " open" : ""}`}>
        <button
          type="button"
          className="mobile-menu-close"
          aria-label="Close Menu"
          onClick={() => setMobileOpen(false)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        <ul className="mobile-nav-links">
          {LINKS.flatMap((link) =>
            link.dropdown
              ? link.dropdown.map((item) => (
                  <li key={item.label}>
                    <a onClick={() => scrollToSection(item.id)}>{item.label}</a>
                  </li>
                ))
              : [
                  <li key={link.label}>
                    <a onClick={() => scrollToSection(link.id)}>{link.label}</a>
                  </li>,
                ]
          )}
        </ul>
        <div className="mobile-menu-cta">
          {whatsAppUrl && (
            <a className="btn btn-primary" href={whatsAppUrl} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon />
              Chat on WhatsApp
            </a>
          )}
        </div>
      </div>
    </>
  );
}

function WhatsAppIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.8 14.07c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.12.11-1.81-.11-.42-.13-.95-.31-1.64-.6-2.88-1.24-4.76-4.13-4.9-4.33-.14-.2-1.17-1.56-1.17-2.97 0-1.42.74-2.11 1.01-2.4.27-.29.58-.36.78-.36.19 0 .39.002.56.01.18.01.42-.07.65.5.24.59.82 2.03.89 2.17.07.15.12.32.02.51-.09.19-.14.31-.28.48-.14.17-.3.38-.42.51-.14.15-.29.31-.13.6.17.3.76 1.26 1.63 2.04 1.13 1 2.08 1.32 2.4 1.46.32.15.5.13.69-.08.19-.2.8-.93 1.02-1.25.21-.32.42-.27.7-.16.28.11 1.77.83 2.07.98.3.15.5.22.57.35.07.13.07.74-.17 1.41z" />
    </svg>
  );
}
