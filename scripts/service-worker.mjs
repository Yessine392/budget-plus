// Génère out/sw.js après `next build` : la liste de tous les fichiers du site, pour un fonctionnement 100 % hors ligne.
// Le nom du cache dépend du contenu : à chaque déploiement, l'ancien cache est remplacé.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const OUT = "out";
const fichiers = [];
const parcourir = (dir) => {
  for (const nom of readdirSync(dir)) {
    const chemin = join(dir, nom);
    if (statSync(chemin).isDirectory()) parcourir(chemin);
    else fichiers.push(chemin);
  }
};
parcourir(OUT);

const hash = createHash("sha256");
const urls = [];
for (const f of fichiers.sort()) {
  const rel = "/" + relative(OUT, f).split(sep).join("/");
  if (rel === "/sw.js" || rel.endsWith(".map")) continue;
  hash.update(rel).update(readFileSync(f));
  // Les pages « dossier/index.html » sont servies à l'adresse « dossier/ »
  urls.push(rel.endsWith("/index.html") ? rel.slice(0, -"index.html".length) : rel);
}
const version = hash.digest("hex").slice(0, 12);

const sw = `/* Service worker de Budget + (généré, version ${version}).
   Il met en cache tout le site à l'installation : l'appli fonctionne ensuite sans réseau.
   Il ne voit passer aucune donnée personnelle : elles sont dans IndexedDB, jamais sur le réseau. */
const CACHE = "budget-plus-${version}";
const FICHIERS = ${JSON.stringify(urls)};

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((cles) => Promise.all(cles.filter((k) => k.startsWith("budget-plus-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  const url = new URL(req.url);
  // Navigation : la page en cache (sans les paramètres), sinon l'accueil, qui sait tout afficher.
  if (req.mode === "navigate") {
    e.respondWith(
      caches.match(url.pathname.endsWith("/") ? url.pathname : url.pathname + "/")
        .then((r) => r || caches.match(url.pathname))
        .then((r) => r || fetch(req).catch(() => caches.match("/")))
    );
    return;
  }
  // Fichiers : d'abord le cache (ils ont un nom unique par version), sinon le réseau.
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req)));
});
`;
writeFileSync(join(OUT, "sw.js"), sw);
console.log(`sw.js : ${urls.length} fichiers en cache (version ${version})`);
