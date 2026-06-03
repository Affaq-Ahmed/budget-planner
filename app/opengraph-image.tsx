import { ImageResponse } from "next/og";
import { SITE, AUTHOR } from "@/lib/site";

// Dynamic 1200×630 social card for the landing page (Open Graph + Twitter).
export const alt = SITE.title;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "80px",
        background:
          "linear-gradient(135deg, #4f46e5 0%, #6366f1 55%, #312e81 100%)",
        color: "#ffffff",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 16,
            background: "rgba(255,255,255,0.15)",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            gap: 6,
            padding: 16,
          }}
        >
          <div
            style={{
              width: 8,
              height: 16,
              background: "#fff",
              borderRadius: 2,
            }}
          />
          <div
            style={{
              width: 8,
              height: 26,
              background: "#fff",
              borderRadius: 2,
            }}
          />
          <div
            style={{
              width: 8,
              height: 34,
              background: "#fff",
              borderRadius: 2,
            }}
          />
        </div>
        <div style={{ fontSize: 40, fontWeight: 700 }}>{SITE.name}</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.05 }}>
          The budget planner that works offline.
        </div>
        <div style={{ fontSize: 30, color: "rgba(255,255,255,0.85)" }}>
          Plan income-first budgets · track spending, savings & debts
        </div>
      </div>

      <div
        style={{
          display: "flex",
          fontSize: 26,
          color: "rgba(255,255,255,0.9)",
        }}
      >
        {SITE.tagline} · by {AUTHOR.name}
      </div>
    </div>,
    { ...size },
  );
}
