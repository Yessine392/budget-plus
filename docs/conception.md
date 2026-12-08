# Budget + : conception

Ce document décrit le modèle de données, l'arborescence du projet et les maquettes textuelles des quatre écrans principaux, avant le code.

## 1. Modèle de données

Tous les montants sont des **entiers en centimes** (`1234` = 12,34 €). Une dépense est négative, un revenu positif. Les dates sont des chaînes `AAAA-MM-JJ` (jour local, sans fuseau), ce qui évite les décalages d'un jour.

```ts
type Compte = {
  id: string;                     // identifiant aléatoire (crypto.randomUUID)
  nom: string;                    // « Compte courant », « Livret A », « Espèces »
  type: "courant" | "epargne" | "especes";
  soldeInitial: number;           // centimes, à la date de création
  dansLeBudget: boolean;          // compte pris en compte dans le reste à vivre (courant, espèces)
  couleur: string; archive: boolean; creeLe: string;
};

type Operation = {
  id: string; compteId: string;
  date: string;                   // AAAA-MM-JJ
  montant: number;                // centimes signés
  libelle: string;                // tel que saisi ou importé
  note?: string;
  categorieId: string;
  source: "manuel" | "import" | "recurrence" | "objectif";
  recurrenceId?: string;          // si générée par une charge récurrente
  echeance?: string;              // date d'échéance de la récurrence couverte
  empreinte?: string;             // pour repérer les doublons à l'import (FITID OFX ou date+montant+libellé)
  objectifId?: string;            // versement vers un objectif d'épargne
  creeLe: string;
};

type Categorie = {
  id: string; nom: string;
  icone: string;                  // nom d'icône lucide
  couleur: string;
  sens: "depense" | "revenu";
  budget: number;                 // enveloppe mensuelle en centimes, 0 = pas d'enveloppe
  ordre: number; archive: boolean;
};

type Regle = {                    // catégorisation automatique
  id: string;
  motif: string;                  // texte normalisé recherché dans le libellé : « CARREFOUR »
  categorieId: string;
  origine: "defaut" | "utilisateur";   // les règles de l'utilisateur passent en premier
  utilisations: number;
};

type Recurrence = {               // charges fixes, abonnements, salaire
  id: string; libelle: string;
  montant: number;                // centimes signés
  categorieId: string; compteId: string;
  frequence: "hebdo" | "mensuelle" | "trimestrielle" | "annuelle";
  prochaine: string;              // prochaine échéance AAAA-MM-JJ
  genre: "charge" | "abonnement" | "revenu";
  rappelJours: number;            // rappel X jours avant (0 = aucun)
  active: boolean;
  debut: string;
};

type Objectif = {                 // épargne
  id: string; nom: string; icone: string; couleur: string;
  cible: number;                  // centimes
  dateCible?: string;
  atteintLe?: string;
  creeLe: string;
};                                // le montant épargné = somme des versements (opérations source « objectif »)

type Reglages = {
  jourDePaie: number;             // 1 à 31 (ramené au dernier jour du mois si besoin)
  revenuMensuel: number;          // centimes, saisi au démarrage
  demarre: boolean; discret: boolean;
  theme: "systeme" | "clair" | "sombre";
};
```

**Stockage.** IndexedDB via Dexie, une table par type et une table `meta` (version du schéma, sel, clés enveloppées). Chaque ligne est rangée sous la forme `{ id, d }` (en clair) ou `{ id, c }` (chiffrée, AES-GCM). Les données tiennent en mémoire (quelques milliers d'opérations au plus), les calculs se font en mémoire : aucun index ne révèle un montant ou un libellé.

**Chiffrement.** Une clé de données AES-GCM 256 bits aléatoire chiffre chaque ligne. Elle est enveloppée par une clé dérivée du code (PBKDF2-SHA-256, 600 000 itérations, sel aléatoire) et, si l'appareil le permet, par une clé issue de la biométrie (WebAuthn, extension PRF). Sans code ni biométrie, les données ne sont pas lisibles.

**Sauvegarde.** Fichier `.budgetplus` : JSON `{ format, version, sel, iv, donnees }`, chiffré avec un mot de passe choisi à l'export. L'import propose « remplacer tout » ou « fusionner » (budget partagé : on fusionne le fichier du conjoint ou du colocataire).

**Reste à vivre.** Sur la période de paie en cours (du dernier jour de paie au prochain) :
`reste = opérations déjà passées sur les comptes du budget + échéances récurrentes encore à venir dans la période`, puis `par jour = reste ÷ jours restants`.

## 2. Arborescence

```
apps/budget-plus/
├─ app/                      pages (App Router, export statique)
│  ├─ layout.tsx             thème, police, coque de l'appli, service worker
│  ├─ page.tsx               Mon mois
│  ├─ demarrage/             démarrage en 1 minute
│  ├─ operations/            liste et recherche des opérations
│  ├─ enveloppes/            catégories et budgets
│  ├─ abonnements/           charges récurrentes et abonnements
│  ├─ objectifs/             objectifs d'épargne
│  ├─ stats/                 statistiques
│  ├─ comptes/               comptes et budget partagé
│  ├─ import/                import du relevé bancaire
│  ├─ reglages/              verrouillage, sauvegarde, thème, données
│  ├─ a-propos/              mission, vie privée, sauvegarde
│  └─ manifest.ts            manifeste PWA
├─ components/               interface (feuille d'ajout, pavé, jauge, graphiques…)
├─ lib/
│  ├─ db.ts                  base Dexie, schéma versionné, migrations
│  ├─ store.ts               état en mémoire et écritures
│  ├─ budget.ts              reste à vivre, enveloppes, objectifs
│  ├─ recurrences.ts         échéances et matérialisation
│  ├─ crypto.ts              AES-GCM, PBKDF2, enveloppe de clés
│  ├─ sauvegarde.ts          export / import chiffrés
│  ├─ regles.ts              catégorisation par règles
│  ├─ abonnements.ts         coût annuel, abonnements oubliés
│  ├─ stats.ts               répartition, 12 mois, comparaison
│  └─ import/                csv.ts, ofx.ts, qif.ts, detecter.ts, doublons.ts
├─ tests/                    tests unitaires (Vitest) + fichiers d'exemple anonymisés
├─ public/                   icônes, service worker
└─ scripts/                  génération du service worker après le build
```

## 3. Maquettes textuelles

### Mon mois

```
┌──────────────────────────────────────┐
│ Budget +              👁  ⚙          │
│ Décembre · paie le 28                │
│                                      │
│        Il te reste                   │
│        412,00 €                      │  ← grand chiffre qui défile
│        jusqu'au 28 décembre          │
│   ╭──────────────────────────╮       │
│   │▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░│ 58 %  │  ← jauge animée (dépensé / prévu)
│   ╰──────────────────────────╯       │
│   soit 21 € par jour · 20 jours      │
│                                      │
│ 💬 Tu tiens bien le cap : 3 € de     │
│    plus par jour que prévu.          │
│                                      │
│ À venir                              │
│  ⚡ EDF            12 déc   − 64 €   │
│  📱 Free mobile    15 déc   − 20 €   │
│                                      │
│ Enveloppes                           │
│  🛒 Courses   ▓▓▓▓▓▓░░  240 / 350 €  │
│  🚌 Transport ▓▓░░░░░░   30 / 75 €   │
│                                      │
│ Dernières opérations                 │
├──────────────────────────────────────┤
│  Mois   Opérations  (＋)  Stats  Plus │  ← actions en bas, à une main
└──────────────────────────────────────┘
```

### Ajout d'une dépense (feuille glissante)

```
┌──────────────────────────────────────┐
│              ───                     │
│  [ Dépense | Revenu ]                │
│                                      │
│            − 12,50 €                 │
│                                      │
│  Suggestion : 🛒 Courses             │
│  🛒 Courses  🍽 Resto  🚌 Transport → │  ← catégories, la plus probable en premier
│  📅 Aujourd'hui   📝 Note   💳 Compte │
│                                      │
│   ┌─────┬─────┬─────┐                │
│   │  1  │  2  │  3  │                │
│   │  4  │  5  │  6  │                │  ← pavé numérique maison
│   │  7  │  8  │  9  │                │
│   │  ,  │  0  │  ⌫  │                │
│   └─────┴─────┴─────┘                │
│  [        Ajouter 12,50 €         ]  │
└──────────────────────────────────────┘
```

### Statistiques

```
┌──────────────────────────────────────┐
│ Statistiques     ‹ Décembre ›        │
│                                      │
│        ╭───────╮   Courses    38 %   │
│       │ 1 240 € │  Logement   31 %   │  ← anneau + légende chiffrée
│        ╰───────╯   Transport  12 %   │
│                                      │
│  Par rapport à novembre : − 86 €     │
│                                      │
│  12 derniers mois                    │
│  ▂ ▃ ▅ ▄ ▃ ▆ ▅ ▄ ▃ ▅ ▄ ▃              │  ← barres dépenses / revenus
│  J F M A M J J A S O N D             │
│  (tableau équivalent pour lecteur    │
│   d'écran)                           │
│                                      │
│  Plus grosses dépenses               │
│   Loyer          5 déc    − 620 €    │
│   Carrefour     14 déc    −  96 €    │
└──────────────────────────────────────┘
```

### Abonnements

```
┌──────────────────────────────────────┐
│ Abonnements et charges               │
│                                      │
│  Tes abonnements te coûtent          │
│  684 € par an                        │
│  soit 57 € par mois                  │
│                                      │
│  🔎 On dirait un abonnement oublié : │
│     DISNEY PLUS · 8,99 € chaque mois │
│     [ L'ajouter ]  [ Ignorer ]       │
│                                      │
│  Abonnements                         │
│   Netflix   le 3   13,49 €  162 €/an │
│   Spotify   le 9   11,12 €  133 €/an │
│  Charges fixes                       │
│   Loyer     le 5    620 €            │
│   EDF       le 12    64 €            │
│  Revenus                             │
│   Salaire   le 28  1 850 €           │
│                                      │
│  [ ＋ Ajouter une charge ]           │
└──────────────────────────────────────┘
```
