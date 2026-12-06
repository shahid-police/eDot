"use client";

import { useContextElement } from "@/context/Context";
import { buildGoldSilverWhatsAppUrl } from "@/lib/goldsilver/whatsapp";

function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

const BADGES = [
  {
    title: "Authentic & Verified Quality",
    desc: "Every piece checked for purity",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M12 2l3 7h7l-5.5 4.5L18.5 21 12 16.5 5.5 21l2-7.5L2 9h7z" />
      </svg>
    ),
  },
  {
    title: "International Designs",
    desc: "Dubai, Turkey, Italy & Thailand",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.5 4 6 4 9s-1.5 6.5-4 9c-2.5-2.5-4-6-4-9s1.5-6.5 4-9z" />
      </svg>
    ),
  },
  {
    title: "For Every Occasion & Budget",
    desc: "Everyday to bridal collections",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="9" cy="8" r="3" />
        <path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2" />
        <circle cx="18" cy="8" r="2.5" />
      </svg>
    ),
  },
  {
    title: "Personal Consultation",
    desc: "Discuss on WhatsApp, visit in person",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M21 11.5a8.4 8.4 0 0 1-1.1 4.2L21 20l-4.3-1.1a8.5 8.5 0 1 1 4.3-7.4z" />
      </svg>
    ),
  },
];

// No live market-rate feed exists in this project (don't invent live bullion prices, and don't
// simulate a successful backend operation where no API exists) - every figure below is a clearly
// unfilled "PKR — / Tola" placeholder rather than a fabricated number, ready to be wired to a real
// rate source later.
const RATES = [
  { metal: "Gold 24K" },
  { metal: "Gold 22K" },
  { metal: "Gold 21K" },
  { metal: "Gold 18K" },
  { metal: "Silver (Pure)" },
];

export default function GoldSilverHero() {
  const { storeWhatsAppNumber } = useContextElement();
  const sellUrl = buildGoldSilverWhatsAppUrl(
    storeWhatsAppNumber,
    "Hi! I'd like to sell my gold/silver jewellery."
  );
  const lastUpdated = new Date().toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <section className="hero" id="gs-hero">
      <div className="container">
        <div className="hero-grid">
          <div className="hero-content">
            <h1 className="hero-title tagline">
              &ldquo;The Nature Holds Its
              <br />
              <span className="gold">Authority</span> Ever&rdquo;
            </h1>
            <p className="hero-desc">
              Exquisite Gold &amp; Silver Jewellery, inspired by international craftsmanship from
              Dubai, Turkey, Italy and Thailand. Latest designs, uncompromised quality and options
              for every style, occasion and budget.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary" onClick={() => scrollToSection("gs-collections")}>
                Explore Collections →
              </a>
              <a className="btn btn-outline" onClick={() => scrollToSection("gs-footer")}>
                Sell Your Jewellery
              </a>
            </div>
            <div className="hero-stats">
              {BADGES.map((badge) => (
                <div key={badge.title} className="stat-item">
                  <div className="stat-icon">{badge.icon}</div>
                  <div>
                    <div className="stat-value">{badge.title}</div>
                    <div className="stat-label">{badge.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="hero-visual">
            <div className="rate-card">
              <div className="rate-card-header">
                <span className="rate-card-label">Latest Gold &amp; Silver Rates</span>
              </div>
              <div className="rate-card-sublabel">Indicative Market Rates</div>
              <div className="rate-list">
                {RATES.map((row) => (
                  <div key={row.metal} className="rate-row">
                    <span className="rate-row-name">{row.metal}</span>
                    <span className="rate-row-value">PKR — / Tola</span>
                  </div>
                ))}
              </div>
              <div className="rate-card-updated">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 3" />
                </svg>
                Last Updated: {lastUpdated}
              </div>
              <div className="rate-card-footnote">
                Rates are indicative and subject to market changes. Final jewellery prices depend
                on purity, weight, making charges and design. Please confirm with our team.
                {sellUrl && (
                  <>
                    {" "}
                    <a href={sellUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--gold-light)", cursor: "pointer" }}>
                      Ask us →
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
