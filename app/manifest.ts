import type { MetadataRoute } from "next";

// PWA manifest (§10.1). Served at /manifest.webmanifest by Next.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cashboard — Budget Planner by Affaq Ahmed",
    short_name: "Cashboard",
    description:
      "Track income, expenses, savings, debts, and budgets — works offline.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0a0a0a",
    theme_color: "#10b981",
    categories: ["finance", "productivity"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Quick Add",
        short_name: "Add",
        description: "Log a new transaction",
        url: "/transactions?quickAdd=1",
      },
    ],
  };
}
