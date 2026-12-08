/** Catégories prêtes à l'emploi. Les identifiants sont fixes pour que les règles par défaut s'y rattachent. */
import type { Categorie } from "./types";

type Def = [id: string, nom: string, icone: string, couleur: string, budget?: number];

const DEPENSES: Def[] = [
  ["logement", "Logement", "House", "#5B8DEF"],
  ["courses", "Courses", "ShoppingCart", "#2BB673", 35000],
  ["transport", "Transport", "Bus", "#F2A93B", 7500],
  ["sante", "Santé", "HeartPulse", "#EF6B73"],
  ["loisirs", "Loisirs", "PartyPopper", "#B57BFF", 6000],
  ["enfants", "Enfants", "Baby", "#FF8FB1"],
  ["abonnements", "Abonnements", "Repeat", "#22C1C3"],
  ["restaurants", "Restos et sorties", "Utensils", "#FF7A45", 5000],
  ["energie", "Énergie", "Zap", "#FFC83D"],
  ["telephone", "Téléphone et internet", "Smartphone", "#4FC3F7"],
  ["assurances", "Assurances", "Shield", "#7E8CE0"],
  ["impots", "Impôts et taxes", "Landmark", "#9AA5B1"],
  ["shopping", "Shopping", "ShoppingBag", "#E879F9"],
  ["cadeaux", "Cadeaux", "Gift", "#F472B6"],
  ["animaux", "Animaux", "PawPrint", "#A3785B"],
  ["voyages", "Voyages", "Plane", "#38BDF8"],
  ["epargne", "Épargne", "PiggyBank", "#34D399"],
  ["divers", "Divers", "CircleEllipsis", "#94A3B8"],
];

const REVENUS: Def[] = [
  ["salaire", "Salaire", "Briefcase", "#2BB673"],
  ["aides", "Aides et allocations", "HandCoins", "#22C1C3"],
  ["remboursements", "Remboursements", "Undo2", "#5B8DEF"],
  ["autres-revenus", "Autres revenus", "Coins", "#A3E635"],
];

export const CATEGORIES_DEFAUT: Categorie[] = [
  ...DEPENSES.map(([id, nom, icone, couleur, budget], i): Categorie => ({ id, nom, icone, couleur, sens: "depense", budget: budget ?? 0, ordre: i, archive: false })),
  ...REVENUS.map(([id, nom, icone, couleur], i): Categorie => ({ id, nom, icone, couleur, sens: "revenu", budget: 0, ordre: 100 + i, archive: false })),
];

export const CATEGORIE_DIVERS = "divers";
export const CATEGORIE_AUTRES_REVENUS = "autres-revenus";

/** Icônes proposées quand on crée une catégorie ou un objectif. */
export const ICONES_PROPOSEES = [
  "House", "ShoppingCart", "Bus", "Car", "Bike", "HeartPulse", "PartyPopper", "Baby", "Repeat", "Utensils", "Zap",
  "Smartphone", "Shield", "Landmark", "ShoppingBag", "Shirt", "Gift", "PawPrint", "Plane", "Umbrella", "GraduationCap",
  "PiggyBank", "Sparkles", "Heart", "Briefcase", "HandCoins", "Coins", "CircleEllipsis",
];

export const COULEURS_PROPOSEES = [
  "#2BB673", "#22C1C3", "#5B8DEF", "#7E8CE0", "#B57BFF", "#E879F9", "#FF8FB1", "#EF6B73", "#FF7A45", "#F2A93B", "#FFC83D", "#A3E635", "#94A3B8",
];
