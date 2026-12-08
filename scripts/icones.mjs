// Génère les icônes PNG de la PWA à partir des SVG (à lancer une fois : node scripts/icones.mjs).
// Utilise Playwright (Chromium) pour le rendu.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { readFileSync } from "node:fs";

const navigateur = await chromium.launch();
const page = await navigateur.newPage();
const rendre = async (svg, taille, sortie) => {
  await page.setViewportSize({ width: taille, height: taille });
  await page.setContent(`<html><body style="margin:0;background:transparent">${readFileSync(svg, "utf8").replace("<svg ", `<svg width="${taille}" height="${taille}" `)}</body></html>`);
  await page.screenshot({ path: sortie, omitBackground: true });
};
await rendre("public/icons/icone.svg", 192, "public/icons/icone-192.png");
await rendre("public/icons/icone.svg", 512, "public/icons/icone-512.png");
await rendre("public/icons/icone-maskable.svg", 512, "public/icons/icone-maskable-512.png");
await rendre("public/icons/icone-maskable.svg", 180, "public/icons/apple-touch-icon.png");
await navigateur.close();
