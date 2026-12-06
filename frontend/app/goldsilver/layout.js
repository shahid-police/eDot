// Scoped to the Gold & Silver experience only. The stylesheet is compiled from nothing - it's a
// static file under /public (public/goldsilver/aurum-gold.css), linked here via a plain <link>
// tag rather than a JS `import`, so it is never routed through Next's shared webpack/PostCSS
// pipeline and can never affect (or be affected by) the main storefront's own Bootstrap-based
// global CSS. Every rule in that file is scoped under .gold-silver-root, so even if the
// stylesheet were ever loaded somewhere unexpected, it still couldn't touch anything outside
// this wrapper. Google Fonts are linked here too, scoped to this route the same way.
export const metadata = {
  title: "E. Gold & Silver | Premium Gold & Silver Jewellery",
  description:
    "Discover exquisite Gold and Silver Jewellery at E. Explore international designs, request personal consultations, reserve your favourite pieces and sell your precious jewellery through professional evaluation.",
  alternates: {
    canonical: "https://empress.pk/goldsilver",
  },
  openGraph: {
    title: "E. Gold & Silver | Premium Gold & Silver Jewellery",
    description:
      "Discover exquisite Gold and Silver Jewellery at E. Explore international designs, request personal consultations, reserve your favourite pieces and sell your precious jewellery through professional evaluation.",
    url: "https://empress.pk/goldsilver",
    siteName: "E.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "E. Gold & Silver | Premium Gold & Silver Jewellery",
    description:
      "Discover exquisite Gold and Silver Jewellery at E. Explore international designs, request personal consultations, reserve your favourite pieces and sell your precious jewellery through professional evaluation.",
  },
};

export default function GoldSilverLayout({ children }) {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Libre+Franklin:wght@300;400;500;600&display=swap"
        rel="stylesheet"
      />
      <link rel="stylesheet" href="/goldsilver/aurum-gold.css" />
      <div className="gold-silver-root">{children}</div>
    </>
  );
}
