import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Budget +",
    short_name: "Budget +",
    description: "Combien il te reste pour finir le mois, sans pub ni pistage. Tes données restent sur ton appareil.",
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#04070d",
    theme_color: "#04070d",
    categories: ["finance", "productivity"],
    icons: [
      { src: "/icons/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icone-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icons/icone.svg", sizes: "any", type: "image/svg+xml" },
    ],
    shortcuts: [{ name: "Ajouter une dépense", url: "/?ajouter=1", icons: [{ src: "/icons/icone-192.png", sizes: "192x192" }] }],
  };
}
