"use client";

import { useContextElement } from "@/context/Context";
import { buildGoldSilverWhatsAppUrl } from "@/lib/goldsilver/whatsapp";

function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function PhoneIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.8 14.07c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.12.11-1.81-.11-.42-.13-.95-.31-1.64-.6-2.88-1.24-4.76-4.13-4.9-4.33-.14-.2-1.17-1.56-1.17-2.97 0-1.42.74-2.11 1.01-2.4.27-.29.58-.36.78-.36.19 0 .39.002.56.01.18.01.42-.07.65.5.24.59.82 2.03.89 2.17.07.15.12.32.02.51-.09.19-.14.31-.28.48-.14.17-.3.38-.42.51-.14.15-.29.31-.13.6.17.3.76 1.26 1.63 2.04 1.13 1 2.08 1.32 2.4 1.46.32.15.5.13.69-.08.19-.2.8-.93 1.02-1.25.21-.32.42-.27.7-.16.28.11 1.77.83 2.07.98.3.15.5.22.57.35.07.13.07.74-.17 1.41z" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 21s-7-6.5-7-11.5A7 7 0 0 1 19 9.5C19 14.5 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.3" />
    </svg>
  );
}

export default function GoldSilverFooter() {
  const { storeWhatsAppNumber } = useContextElement();
  const whatsAppUrl = buildGoldSilverWhatsAppUrl(storeWhatsAppNumber, "Hi! I have a question about E. Gold & Silver.");

  return (
    <footer className="footer" id="gs-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <span className="logo">
              <span className="logo-main">
                <span className="logo-e">E.</span> Gold <span className="logo-amp">&amp;</span> Silver
              </span>
              <span className="logo-sub">by Empress.pk</span>
            </span>
            <p className="footer-tagline">&ldquo;The Nature Holds Its Authority Ever&rdquo;</p>
          </div>
          <div className="footer-col">
            <h4 className="footer-title">Get in Touch</h4>
            <ul className="footer-contact-list">
              <li className="footer-contact-item">
                <span className="footer-contact-icon">
                  <PhoneIcon />
                </span>
                <span className="footer-contact-text">
                  <span className="footer-contact-label">Call Us</span>
                  {whatsAppUrl ? (
                    <a className="footer-contact-value is-link" href={whatsAppUrl} target="_blank" rel="noopener noreferrer">
                      {storeWhatsAppNumber}
                    </a>
                  ) : (
                    <span className="footer-contact-value">Available via WhatsApp</span>
                  )}
                </span>
              </li>
              <li className="footer-contact-item">
                <span className="footer-contact-icon">
                  <WhatsAppIcon />
                </span>
                <span className="footer-contact-text">
                  <span className="footer-contact-label">WhatsApp</span>
                  {whatsAppUrl ? (
                    <a className="footer-contact-value is-link" href={whatsAppUrl} target="_blank" rel="noopener noreferrer">
                      Chat with our team
                    </a>
                  ) : (
                    <span className="footer-contact-value">Coming soon</span>
                  )}
                </span>
              </li>
              <li className="footer-contact-item">
                <span className="footer-contact-icon">
                  <PinIcon />
                </span>
                <span className="footer-contact-text">
                  <span className="footer-contact-label">Visit Us</span>
                  <a className="footer-contact-value is-link" href="/contact-us">
                    By Appointment Only
                  </a>
                </span>
              </li>
            </ul>
          </div>
          <div className="footer-col">
            <h4 className="footer-title">Quick Links</h4>
            <ul className="footer-links">
              <li><a onClick={() => scrollToSection("gs-collections")}>Gold Jewellery</a></li>
              <li><a onClick={() => scrollToSection("gs-collections")}>Silver Jewellery</a></li>
              <li><a onClick={() => scrollToSection("gs-consultation")}>Sell Your Jewellery</a></li>
              <li><a onClick={() => scrollToSection("gs-hero")}>Latest Rates</a></li>
            </ul>
          </div>
          <div className="footer-col">
            <h4 className="footer-title">Support</h4>
            <ul className="footer-links">
              <li><a href="/faq">FAQs</a></li>
              <li><span style={{ opacity: 0.5, cursor: "default" }}>Privacy Policy</span></li>
              <li><span style={{ opacity: 0.5, cursor: "default" }}>Terms &amp; Conditions</span></li>
              <li><a href="/contact-us">Contact Us</a></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <p className="footer-copy">&copy; {new Date().getFullYear()} E. Gold &amp; Silver by Empress.pk. All rights reserved.</p>
          <p className="footer-copy"><a href="/" style={{ cursor: "pointer" }}>Back to Main Store</a></p>
        </div>
      </div>
    </footer>
  );
}
