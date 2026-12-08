# Budget +

**Savoir en un coup d'œil combien il te reste pour finir le mois.**
Une application libre de [Code Commun](https://github.com/Yessine392/code-commun) : gratuite, sans publicité, sans pistage. Tes données restent sur ton appareil.

<p>
  <img src="docs/captures/mon-mois.png" width="200" alt="Écran Mon mois">
  <img src="docs/captures/ajout.png" width="200" alt="Ajout d'une dépense">
  <img src="docs/captures/stats.png" width="200" alt="Statistiques">
  <img src="docs/captures/abonnements.png" width="200" alt="Abonnements">
</p>

## Ce que fait l'appli

- **Démarrage en 1 minute** : revenu, jour de paie, charges fixes → reste à vivre du mois et par jour.
- **Mon mois** : « Il te reste 798 € jusqu'au 27 décembre, soit 40 € par jour », jauge animée, prochaines charges, message bienveillant.
- **Ajout en 2 secondes** : bouton +, pavé numérique, catégorie suggérée selon les habitudes.
- **Import du relevé** CSV, OFX ou QIF : colonnes détectées, aperçu, doublons repérés, catégorisation par règles qui apprennent des corrections.
- **Enveloppes** par catégorie, **abonnements** (coût annuel, rappels, abonnements oubliés), **objectifs d'épargne**, **statistiques**, **plusieurs comptes**, **budget partagé** par fichier.
- **Confidentialité** : IndexedDB uniquement, verrouillage par code ou biométrie (WebAuthn PRF) avec chiffrement AES-GCM, sauvegarde chiffrée.
- **Hors ligne** complet (PWA installable), mode sombre et clair, mode discret, `prefers-reduced-motion` respecté.

La conception (modèle de données, arborescence, maquettes) est dans [docs/conception.md](docs/conception.md).

## Lancer en local

Prérequis : Node.js 20 ou plus.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # tests unitaires (Vitest)
npm run lint       # vérification TypeScript
npm run build      # site statique dans out/, avec le service worker
npx serve out      # tester le build (le hors-ligne ne marche qu'avec le build)
```

Pour découvrir l'appli sans rien saisir, choisis « Découvrir avec un exemple » au premier lancement.

## Déployer sur Vercel

1. Sur Vercel, **Add New… > Project**, importer le dépôt `budget-plus`. Le framework Next.js est détecté tout seul.
2. Déployer. Aucune variable d'environnement n'est nécessaire.

Le site est 100 % statique (`output: "export"`) : aucune route serveur n'existe, donc aucune donnée personnelle ne peut être envoyée. `vercel.json` ajoute les en-têtes de sécurité, dont une Content-Security-Policy `connect-src 'self'` qui empêche toute requête vers un autre site.

## Structure

```
app/              pages (une par écran) et manifeste PWA
components/       interface ; components/ecrans/ contient chaque écran
lib/db.ts         base IndexedDB (Dexie), lignes en clair ou chiffrées
lib/store.ts      état en mémoire et écritures
lib/budget.ts     période de paie, reste à vivre, enveloppes, objectifs
lib/recurrences.ts  échéances, matérialisation, coût annuel
lib/regles.ts     catégorisation par règles
lib/crypto.ts     AES-GCM, PBKDF2, enveloppe de clés
lib/sauvegarde.ts export / import chiffrés, fusion
lib/import/       un analyseur par format : csv.ts, ofx.ts, qif.ts
tests/            tests unitaires et relevés d'exemple anonymisés
scripts/          service worker (après le build), icônes
```

## Choix techniques

- **Montants en centimes entiers**, jamais de nombres à virgule ; affichage `Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })`.
- **Dates en jours locaux** `AAAA-MM-JJ`, sans fuseau horaire.
- **Reste à vivre** = opérations de la période de paie sur les comptes du budget + échéances récurrentes encore à venir d'ici la prochaine paie.
- **Chiffrement** : une clé de données AES-GCM 256 bits aléatoire, enveloppée par une clé dérivée du code (PBKDF2-SHA-256, 600 000 itérations) et, si l'appareil gère l'extension WebAuthn PRF, par un secret biométrique. Chaque ligne est chiffrée avec un vecteur d'initialisation unique.
- **Graphiques** en SVG maison, plus légers qu'une bibliothèque, avec un équivalent en tableau pour les lecteurs d'écran.
- **Animations** avec Motion, chargé en deux temps (`LazyMotion`).

## Licence

Logiciel libre, comme tout Code Commun.
