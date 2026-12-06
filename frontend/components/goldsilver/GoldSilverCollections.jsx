"use client";

import { useState } from "react";
import { useContextElement } from "@/context/Context";
import { buildGoldSilverWhatsAppUrl } from "@/lib/goldsilver/whatsapp";

// Category-level cards, not individual priced products - no actual products, prices or purity
// specifications exist yet for this catalog, so each card links out to a real WhatsApp
// conversation instead of a fake "Add to cart" that has nothing behind it.
const COLLECTIONS = [
  { name: "Gold Jewellery", image: "collection-gold-jewellery.jpg", metal: "gold" },
  { name: "Silver Jewellery", image: "collection-silver-jewellery.jpg", metal: "silver" },
  { name: "Rings & Bands", image: "collection-rings-bands.jpg", metal: "silver" },
  { name: "Necklaces & Pendants", image: "collection-necklaces-pendants.jpg", metal: "gold" },
  { name: "Bangles & Bracelets", image: "collection-bangles-bracelets.jpg", metal: "gold" },
  { name: "Bridal Collection", image: "collection-bridal.jpg", metal: "gold" },
];

const FILTERS = [
  { key: "both", label: "Both" },
  { key: "gold", label: "Gold" },
  { key: "silver", label: "Silver" },
];

function ArrowIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

export default function GoldSilverCollections() {
  const { storeWhatsAppNumber } = useContextElement();
  const [filter, setFilter] = useState("both");
  const visible = filter === "both" ? COLLECTIONS : COLLECTIONS.filter((c) => c.metal === filter);

  return (
    <section className="products" id="gs-collections">
      <div className="container">
        <div className="section-header">
          <div className="section-label">Our Collections</div>
          <h2 className="section-title">Explore Our Precious Collections</h2>
        </div>
        <div className="filter-chips">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`filter-chip${filter === f.key ? " active" : ""}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="products-grid">
          {visible.map((collection) => {
            const whatsAppUrl = buildGoldSilverWhatsAppUrl(
              storeWhatsAppNumber,
              `Hi! I'd like to know more about your ${collection.name} collection.`
            );
            return (
              <div key={collection.name} className="product-card">
                <div className="product-image">
                  <img src={`/goldsilver/images/${collection.image}`} alt={collection.name} />
                </div>
                <div className="product-info">
                  <h3 className="product-name">{collection.name}</h3>
                  {whatsAppUrl ? (
                    <a
                      className="product-link"
                      href={whatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Ask about ${collection.name}`}
                    >
                      <ArrowIcon />
                    </a>
                  ) : (
                    <span className="product-link" style={{ opacity: 0.5, cursor: "default" }}>
                      <ArrowIcon />
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
