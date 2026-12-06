"use client";

import { useContextElement } from "@/context/Context";
import { buildGoldSilverWhatsAppUrl } from "@/lib/goldsilver/whatsapp";

function WhatsAppIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.8 14.07c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.12.11-1.81-.11-.42-.13-.95-.31-1.64-.6-2.88-1.24-4.76-4.13-4.9-4.33-.14-.2-1.17-1.56-1.17-2.97 0-1.42.74-2.11 1.01-2.4.27-.29.58-.36.78-.36.19 0 .39.002.56.01.18.01.42-.07.65.5.24.59.82 2.03.89 2.17.07.15.12.32.02.51-.09.19-.14.31-.28.48-.14.17-.3.38-.42.51-.14.15-.29.31-.13.6.17.3.76 1.26 1.63 2.04 1.13 1 2.08 1.32 2.4 1.46.32.15.5.13.69-.08.19-.2.8-.93 1.02-1.25.21-.32.42-.27.7-.16.28.11 1.77.83 2.07.98.3.15.5.22.57.35.07.13.07.74-.17 1.41z" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 21s-7-6.5-7-11.5A7 7 0 0 1 19 9.5C19 14.5 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.3" />
    </svg>
  );
}

export default function GoldSilverConsultation() {
  const { storeWhatsAppNumber } = useContextElement();
  const chatUrl = buildGoldSilverWhatsAppUrl(storeWhatsAppNumber, "Hi! I'd like to discuss Gold & Silver jewellery.");
  const visitUrl = buildGoldSilverWhatsAppUrl(storeWhatsAppNumber, "Hi! I'd like to book a visit to see your Gold & Silver jewellery in person.");

  return (
    <section className="cta-bg" id="gs-consultation">
      <img className="cta-bg-image" src="/goldsilver/images/bgring.webp" alt="" />
      <div className="container">
        <div className="cta-bg-inner">
          <h2 className="cta-bg-title">Book Your Jewellery Consultation Today</h2>
          <div className="cta-bg-actions">
            {chatUrl && (
              <a className="btn btn-primary" href={chatUrl} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon />
                Chat on WhatsApp
              </a>
            )}
            {visitUrl && (
              <a className="btn btn-outline" href={visitUrl} target="_blank" rel="noopener noreferrer">
                <PinIcon />
                Book a Visit
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
