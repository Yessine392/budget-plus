import type { NextConfig } from "next";

/**
 * Budget + est un site 100 % statique : `next build` produit le dossier `out/`,
 * servi tel quel par Vercel. Aucune route serveur n'existe, donc aucune donnée
 * personnelle ne peut être envoyée à un serveur.
 */
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  poweredByHeader: false,
  reactStrictMode: true,
  images: { unoptimized: true },
};
export default config;
