"use client";

// A static announcement-style pill - previously a clickable button that opened a team-intro
// modal, now just a "Coming Soon" badge with no click behavior (the modal was removed).
export default function BehindTheSuccess() {
  return (
    <div className="d-flex justify-content-center" style={{ margin: 0, padding: 0, lineHeight: 0 }}>
      <div
        className="d-flex flex-column align-items-center justify-content-center text-uppercase"
        style={{
          background: "var(--main)",
          border: "none",
          borderRadius: "0 0 14px 14px",
          margin: 0,
          padding: "10px 28px",
          fontSize: 13,
          lineHeight: 1.4,
          letterSpacing: 1.2,
        }}
      >
        <span className="fw-medium">
          <span style={{ color: "#ffffff" }}>Gold</span>
          <span style={{ color: "var(--primary)" }}> &amp; </span>
          <span style={{ color: "#ffffff" }}>Silver</span>
        </span>
        <span className="fw-medium" style={{ color: "#ffffff" }}>
          Coming Soon
        </span>
      </div>
    </div>
  );
}
