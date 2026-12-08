"use client";

import { useEffect, useRef } from "react";

const SERVICES = [
  {
    title: "Buy Gold Jewellery",
    desc: "Timeless and contemporary designs in verified purity.",
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="12" cy="12" r="8" />
        <path d="M12 4v16M4 12h16" strokeOpacity="0.5" />
      </svg>
    ),
  },
  {
    title: "Buy Silver Jewellery",
    desc: "Elegant silver jewellery for everyday wear and special occasions.",
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M12 2l3 7h7l-5.5 4.5L18.5 21 12 16.5 5.5 21l2-7.5L2 9h7z" />
      </svg>
    ),
  },
  {
    title: "Book Your Favourite",
    desc: "Reserve a design online, discuss on WhatsApp and finalize with a physical visit.",
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="3" y="4" width="18" height="18" rx="1" />
        <path d="M8 2v4M16 2v4M3 10h18" />
        <path d="M8.5 15l1.8 1.8L15.5 13" />
      </svg>
    ),
  },
  {
    title: "Sell Your Jewellery",
    desc: "Get a professional evaluation with our advanced laser testing and a competitive offer.",
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M4 15h4l2-10 4 16 2-10h4" />
      </svg>
    ),
  },
];

export default function GoldSilverServices() {
  const gridRef = useRef(null);

  // On mobile there's no real hover - instead, treat whichever card is scrolled to the
  // center of the viewport as "active" so the same highlight effect still happens as the
  // user scrolls up/down. On desktop, where a whole row enters the center band at once,
  // each card is staggered by its index so they light up one by one instead of together.
  useEffect(() => {
    const cards = Array.from(gridRef.current?.querySelectorAll(".service-card") ?? []);
    if (!cards.length) return;

    const timeouts = new Map();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const card = entry.target;
          const index = cards.indexOf(card);
          clearTimeout(timeouts.get(card));
          const delay = entry.isIntersecting ? index * 350 : 0;
          timeouts.set(
            card,
            setTimeout(() => card.classList.toggle("is-active", entry.isIntersecting), delay)
          );
        });
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 }
    );

    cards.forEach((card) => observer.observe(card));
    return () => {
      observer.disconnect();
      timeouts.forEach((id) => clearTimeout(id));
    };
  }, []);

  return (
    <section className="services" id="gs-services">
      <div className="container">
        <div className="section-header">
          <div className="section-label">Our Services</div>
          <h2 className="section-title">A Complete Precious Jewellery Experience</h2>
        </div>
        <div className="services-grid" ref={gridRef}>
          {SERVICES.map((service) => (
            <div key={service.title} className="service-card">
              <div className="service-icon">{service.icon}</div>
              <h3 className="service-title">{service.title}</h3>
              <p className="service-desc">{service.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
