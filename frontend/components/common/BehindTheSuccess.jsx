"use client";

import { useEffect, useState } from "react";

const TEAM = [
  { name: "Asif", image: "/images/team/asif.webp" },
  { name: "Fatima", image: "/images/team/fatima.webp" },
  { name: "Imran", image: "/images/team/imran.webp" },
];

// A clickable announcement-style tab that opens a modal introducing the team. Deliberately a
// plain React-controlled overlay (no Bootstrap Modal instance, no data-bs-* attributes) - only
// used on the homepage, unlike the site's other modals, and open/close is driven entirely by
// local state so there's no dependency on Bootstrap's JS correctly picking up this dynamically
// positioned element.
export default function BehindTheSuccess() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <div className="d-flex justify-content-center" style={{ margin: 0, padding: 0, lineHeight: 0 }}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="d-flex align-items-center justify-content-center gap-2 text-uppercase"
          style={{
            background: "var(--main)",
            color: "var(--primary)",
            border: "none",
            borderRadius: "0 0 14px 14px",
            margin: 0,
            padding: "10px 28px",
            fontSize: 13,
            lineHeight: "normal",
            letterSpacing: 1.2,
            cursor: "pointer",
          }}
        >
          <i className="icon-user-2" />
          <span className="fw-medium">Behind the Success</span>
          <i
            className="icon-arrow-angle-down"
            style={{
              transition: "transform 0.2s ease",
              transform: open ? "rotate(180deg)" : "rotate(0deg)",
            }}
          />
        </button>
      </div>

      {open && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 2000,
            background: "rgba(20, 12, 7, 0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              position: "relative",
              width: "100%",
              maxWidth: 1140,
              background: "#fff",
              borderRadius: 16,
              overflow: "hidden",
              boxShadow: "0 20px 60px rgba(0,0,0,0.35)",
            }}
          >
            <button
              type="button"
              aria-label="Close"
              onClick={() => setOpen(false)}
              style={{
                position: "absolute",
                top: 16,
                right: 16,
                zIndex: 3,
                width: 36,
                height: 36,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "50%",
                background: "rgba(0, 0, 0, 0.35)",
                color: "#fff",
                border: "none",
                cursor: "pointer",
              }}
            >
              <i className="icon-close" />
            </button>

            <div className="d-flex">
              {TEAM.map((member) => (
                <div
                  key={member.name}
                  style={{ flex: "1 1 0", aspectRatio: "4 / 5", position: "relative" }}
                >
                  <img
                    src={member.image}
                    alt={member.name}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      display: "block",
                      filter: "grayscale(0.15)",
                    }}
                  />
                </div>
              ))}
            </div>

            <div
              className="text-center"
              style={{ background: "#F7F4EF", padding: "12px 24px" }}
            >
              <p
                className="mb-0"
                style={{
                  color: "#8A6A1F",
                  letterSpacing: 1.5,
                  fontSize: "clamp(11px, 1.3vw, 13px)",
                  textTransform: "uppercase",
                }}
              >
                People Behind
              </p>
              <h2
                className="fw-semibold mb-0"
                style={{
                  color: "#8A6A1F",
                  letterSpacing: 1,
                  textTransform: "uppercase",
                  fontSize: "clamp(18px, 2.4vw, 24px)",
                }}
              >
                The Success
              </h2>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
